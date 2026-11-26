import { Encabezado, Proximamente } from "@/components/encabezado";
import { exigirRol, NOMBRE_DE_ROL, type Perfil } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

// Lee la sesión (cookies) en cada petición: no se prerenderiza.
export const instant = false;

export default async function PanelAdmin() {
  const { user, perfil } = await exigirRol("administrador");

  // RLS deja ver todos los perfiles solo a un administrador activo.
  const supabase = await crearClienteServidor();
  const { data: perfiles } = await supabase
    .from("perfiles")
    .select("id, rol, nombres, apellidos, codigo_estudiante, grado, activo")
    .order("rol")
    .order("apellidos")
    .returns<Perfil[]>();

  return (
    <>
      <Encabezado perfil={perfil} correo={user.email ?? ""} />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-8">
        <h1 className="text-2xl font-bold">Usuarios</h1>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Grado</th>
                <th className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {(perfiles ?? []).map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    {`${p.nombres} ${p.apellidos}`.trim() || "Sin nombre"}
                  </td>
                  <td className="px-4 py-3">{NOMBRE_DE_ROL[p.rol]}</td>
                  <td className="px-4 py-3 font-mono">{p.codigo_estudiante ?? "—"}</td>
                  <td className="px-4 py-3">{p.grado ? `${p.grado}°` : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={p.activo ? "text-green-700" : "text-slate-400"}>
                      {p.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Proximamente
          titulo="Fase 2"
          items={["Crear profesores y estudiantes", "Desactivar usuarios", "Habilitar materias"]}
        />
      </main>
    </>
  );
}
