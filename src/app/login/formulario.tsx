"use client";

import { useActionState } from "react";
import { iniciarSesion, type EstadoLogin } from "@/app/acciones";

const inicial: EstadoLogin = { error: null };

const estiloCampo =
  "rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base font-normal outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20";

export function FormularioLogin() {
  const [estado, accion, enviando] = useActionState(iniciarSesion, inicial);

  return (
    <form action={accion} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Correo institucional
        <input name="correo" type="email" autoComplete="username" required className={estiloCampo} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Contraseña
        <input
          name="clave"
          type="password"
          autoComplete="current-password"
          required
          className={estiloCampo}
        />
      </label>

      {estado.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="mt-2 rounded-lg bg-blue-800 px-4 py-2.5 font-medium text-white hover:bg-blue-900 disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
