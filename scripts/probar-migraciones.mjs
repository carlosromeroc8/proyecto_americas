// Prueba las migraciones de supabase/migrations en Postgres local (PGlite), sin Docker.
// Simula lo mínimo de Supabase: el esquema auth, auth.uid() y los roles anon/authenticated.
// Uso: npm run test:db

import { PGlite } from "@electric-sql/pglite";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const carpeta = path.join(process.cwd(), "supabase", "migrations");
const db = new PGlite();

let fallos = 0;
function comprobar(nombre, ok, detalle = "") {
  console.log(`${ok ? "OK  " : "FALLA"} ${nombre}${detalle ? ` — ${detalle}` : ""}`);
  if (!ok) fallos++;
}
async function fallaCon(nombre, sql, params) {
  try {
    if (params) await db.query(sql, params);
    else await db.exec(sql);
    comprobar(nombre, false, "se esperaba un error y no lo hubo");
  } catch (e) {
    comprobar(nombre, true, e.message.split("\n")[0]);
  }
}

// ─── Simulación de Supabase ───────────────────────────────────────────────────
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique,
    raw_app_meta_data jsonb not null default '{}',
    raw_user_meta_data jsonb not null default '{}'
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`);

// ─── Migraciones en orden ─────────────────────────────────────────────────────
const archivos = (await readdir(carpeta)).filter((f) => f.endsWith(".sql")).sort();
for (const archivo of archivos) {
  await db.exec(await readFile(path.join(carpeta, archivo), "utf8"));
  console.log(`Migración aplicada: ${archivo}`);
}

// Permisos por defecto que Supabase da en el esquema public.
await db.exec(`
  grant usage on schema public to anon, authenticated;
  grant all on all tables in schema public to anon, authenticated;
`);

async function crearUsuario(email, appMeta = {}, userMeta = {}) {
  const { rows } = await db.query(
    "insert into auth.users (email, raw_app_meta_data, raw_user_meta_data) values ($1, $2, $3) returning id",
    [email, JSON.stringify(appMeta), JSON.stringify(userMeta)],
  );
  return rows[0].id;
}
async function comoUsuario(id, fn) {
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}
const perfil = async (id) =>
  (await db.query("select * from public.perfiles where id = $1", [id])).rows[0];

// ─── Perfiles y código de estudiante ──────────────────────────────────────────
const admin = await crearUsuario("admin@demo.test", { rol: "administrador" }, { nombres: "Ana", apellidos: "Admin" });
const profe = await crearUsuario("profe@demo.test", { rol: "profesor", grado: "9" });
const est = await crearUsuario("est@demo.test", { rol: "estudiante", grado: "9" }, { nombres: "Luis" });
const sinRol = await crearUsuario("sinrol@demo.test", {}, { rol: "administrador" }); // rol en user_meta: debe ignorarse

const pAdmin = await perfil(admin);
const pProfe = await perfil(profe);
const pEst = await perfil(est);
const pSinRol = await perfil(sinRol);

comprobar("el trigger crea un perfil por usuario", !!(pAdmin && pProfe && pEst && pSinRol));
comprobar("rol tomado de app_metadata", pAdmin.rol === "administrador" && pProfe.rol === "profesor");
comprobar("rol en user_metadata se ignora (queda estudiante)", pSinRol.rol === "estudiante");
comprobar("estudiante con código A00 + 6 dígitos", /^A00\d{6}$/.test(pEst.codigo_estudiante), pEst.codigo_estudiante);
comprobar("profesor y admin sin código ni grado", !pProfe.codigo_estudiante && pProfe.grado === null && !pAdmin.codigo_estudiante);
comprobar("nombre tomado de user_metadata", pEst.nombres === "Luis" && pAdmin.apellidos === "Admin");

// 300 estudiantes más: todos los códigos distintos y con formato válido.
for (let i = 0; i < 300; i++) await crearUsuario(`e${i}@demo.test`, { rol: "estudiante", grado: String(8 + (i % 4)) });
const { rows: [stats] } = await db.query(`
  select count(*)::int total, count(distinct codigo_estudiante)::int distintos,
         bool_and(codigo_estudiante ~ '^A00[0-9]{6}$') formato
  from public.perfiles where rol = 'estudiante'`);
comprobar("códigos únicos y válidos en 302 estudiantes", stats.total === stats.distintos && stats.formato, `${stats.distintos}/${stats.total}`);

await db.query("update public.perfiles set codigo_estudiante = 'A00000000' where id = $1", [est]);
comprobar("el código de un estudiante no se puede cambiar", (await perfil(est)).codigo_estudiante === pEst.codigo_estudiante);

await fallaCon("grado fuera de 8–11 se rechaza", "update public.perfiles set grado = 12 where id = $1", [est]);

// ─── Seguridad por fila ───────────────────────────────────────────────────────
const vistosPorEst = await comoUsuario(est, async () => (await db.query("select id from public.perfiles")).rows);
comprobar("un estudiante solo ve su propio perfil", vistosPorEst.length === 1 && vistosPorEst[0].id === est);

await comoUsuario(est, () => db.query("update public.perfiles set rol = 'administrador' where id = $1", [est]));
comprobar("un estudiante no puede subirse de rol", (await perfil(est)).rol === "estudiante");

const vistosPorProfe = await comoUsuario(profe, async () => (await db.query("select id from public.perfiles")).rows);
comprobar("un profesor solo ve su propio perfil (por ahora)", vistosPorProfe.length === 1);

const vistosPorAdmin = await comoUsuario(admin, async () => (await db.query("select count(*)::int n from public.perfiles")).rows[0].n);
comprobar("el administrador ve todos los perfiles", vistosPorAdmin === 304, `${vistosPorAdmin}`);

const nuevoEst = await crearUsuario("cambio@demo.test", { rol: "profesor" });
await comoUsuario(admin, () =>
  db.query("update public.perfiles set rol = 'estudiante', grado = 10 where id = $1", [nuevoEst]),
);
const pCambio = await perfil(nuevoEst);
comprobar(
  "si el admin pasa a alguien a estudiante, recibe código",
  pCambio.rol === "estudiante" && /^A00\d{6}$/.test(pCambio.codigo_estudiante),
  pCambio.codigo_estudiante,
);

await comoUsuario(admin, () => db.query("update public.perfiles set activo = false where id = $1", [profe]));
comprobar("el administrador puede desactivar un usuario", (await perfil(profe)).activo === false);

await fallaCon(
  "nadie inserta perfiles desde la app",
  "set role authenticated; insert into public.perfiles (id) values (gen_random_uuid())",
).finally(() => db.exec("reset role"));

await comoUsuario(admin, () => db.query("update public.perfiles set activo = false where id = $1", [admin]));
const adminInactivoVe = await comoUsuario(admin, async () => (await db.query("select count(*)::int n from public.perfiles")).rows[0].n);
comprobar("un administrador desactivado pierde sus permisos", adminInactivoVe === 1, `${adminInactivoVe}`);

await comoUsuario(admin, () => db.query("update public.perfiles set activo = true where id = $1", [admin]));
comprobar("y no puede reactivarse a sí mismo", (await perfil(admin)).activo === false);

const anonVe = await (async () => {
  await db.exec("set role anon");
  try { return (await db.query("select count(*)::int n from public.perfiles")).rows[0].n; }
  finally { await db.exec("reset role"); }
})();
comprobar("un visitante sin sesión no ve perfiles", anonVe === 0);

console.log(fallos ? `\n${fallos} prueba(s) fallaron.` : "\nTodas las pruebas pasaron.");
process.exit(fallos ? 1 : 0);
