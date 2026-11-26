import { cerrarSesion } from "@/app/acciones";

export default function CuentaInactiva() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold">Tu cuenta está desactivada</h1>
        <p className="mt-2 text-sm text-slate-600">
          Si crees que es un error, comunícate con coordinación.
        </p>
        <form action={cerrarSesion} className="mt-5">
          <button className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900">
            Volver al inicio de sesión
          </button>
        </form>
      </div>
    </main>
  );
}
