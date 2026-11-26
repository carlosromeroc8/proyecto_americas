import { redirect } from "next/navigation";
import { obtenerSesion } from "@/lib/sesion";
import { FormularioLogin } from "./formulario";

// Lee la sesión (cookies) en cada petición: no se prerenderiza.
export const instant = false;

export default async function PaginaLogin() {
  if (await obtenerSesion()) redirect("/");

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-800">Colegio</p>
          <h1 className="text-3xl font-bold">Banner Américas</h1>
          <p className="mt-2 text-sm text-slate-600">Notas, actividades y material de estudio.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <FormularioLogin />
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">
          ¿No tienes cuenta o olvidaste tu contraseña? Pídela a coordinación.
        </p>
      </div>
    </main>
  );
}
