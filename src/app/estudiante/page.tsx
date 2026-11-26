import { Encabezado, Proximamente } from "@/components/encabezado";
import { exigirRol } from "@/lib/sesion";

// Lee la sesión (cookies) en cada petición: no se prerenderiza.
export const instant = false;

export default async function PanelEstudiante() {
  const { user, perfil } = await exigirRol("estudiante");

  return (
    <>
      <Encabezado perfil={perfil} correo={user.email ?? ""} />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-8">
        <section className="rounded-2xl bg-blue-900 p-6 text-white">
          <p className="text-sm text-blue-200">Tu código de estudiante</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-wider">
            {perfil.codigo_estudiante}
          </p>
          <p className="mt-2 text-sm text-blue-200">
            {perfil.grado ? `Grado ${perfil.grado}°` : "Grado sin asignar"}
          </p>
        </section>
        <Proximamente
          titulo="Próximamente"
          items={[
            "Materias y material de estudio",
            "Actividades y entregas",
            "Notas por periodo",
            "Autoevaluación y eventos",
          ]}
        />
      </main>
    </>
  );
}
