import { redirect } from "next/navigation";
import { obtenerSesion, RUTA_DE_ROL } from "@/lib/sesion";

// Lee la sesión (cookies) en cada petición: no se prerenderiza.
export const instant = false;

// La raíz solo reparte: sin sesión al login, con sesión a la sección de su rol.
export default async function Inicio() {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  if (!sesion.perfil || !sesion.perfil.activo) redirect("/inactivo");
  redirect(RUTA_DE_ROL[sesion.perfil.rol]);
}
