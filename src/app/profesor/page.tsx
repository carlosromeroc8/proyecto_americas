import { Encabezado, Proximamente } from "@/components/encabezado";
import { exigirRol } from "@/lib/sesion";

// Lee la sesión (cookies) en cada petición: no se prerenderiza.
export const instant = false;

export default async function PanelProfesor() {
  const { user, perfil } = await exigirRol("profesor");

  return (
    <>
      <Encabezado perfil={perfil} correo={user.email ?? ""} />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-8">
        <h1 className="text-2xl font-bold">Hola, {perfil.nombres || "profe"}</h1>
        <Proximamente
          titulo="Próximamente"
          items={[
            "Material y actividades con fecha límite",
            "Notas de tus estudiantes",
            "Asistencia por clase",
            "Eventos de la institución",
          ]}
        />
      </main>
    </>
  );
}
