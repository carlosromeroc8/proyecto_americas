import { cerrarSesion } from "@/app/acciones";
import { NOMBRE_DE_ROL, type Perfil } from "@/lib/sesion";

export function Encabezado({ perfil, correo }: { perfil: Perfil; correo: string }) {
  const nombre = `${perfil.nombres} ${perfil.apellidos}`.trim() || correo;
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
        <div>
          <p className="font-bold text-blue-900">Banner Américas</p>
          <p className="text-sm text-slate-600">
            {nombre} · {NOMBRE_DE_ROL[perfil.rol]}
          </p>
        </div>
        <form action={cerrarSesion}>
          <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100">
            Cerrar sesión
          </button>
        </form>
      </div>
    </header>
  );
}

export function Proximamente({ titulo, items }: { titulo: string; items: string[] }) {
  return (
    <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6">
      <h2 className="font-semibold">{titulo}</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </section>
  );
}
