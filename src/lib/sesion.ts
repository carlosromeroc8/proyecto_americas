import "server-only";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export type Rol = "estudiante" | "profesor" | "administrador";

export type Perfil = {
  id: string;
  rol: Rol;
  nombres: string;
  apellidos: string;
  codigo_estudiante: string | null;
  grado: number | null;
  activo: boolean;
};

export const RUTA_DE_ROL: Record<Rol, string> = {
  estudiante: "/estudiante",
  profesor: "/profesor",
  administrador: "/admin",
};

export const NOMBRE_DE_ROL: Record<Rol, string> = {
  estudiante: "Estudiante",
  profesor: "Profesor",
  administrador: "Administrador",
};

// Usuario con sesión y su perfil, o null si no hay sesión.
export async function obtenerSesion() {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: perfil } = await supabase
    .from("perfiles")
    .select("id, rol, nombres, apellidos, codigo_estudiante, grado, activo")
    .eq("id", user.id)
    .single<Perfil>();

  return { user, perfil };
}

// Garantiza que quien ve la página tiene sesión, está activo y tiene el rol pedido.
// Si tiene otro rol, lo manda a su propia sección.
export async function exigirRol(rol: Rol) {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  const { user, perfil } = sesion;
  if (!perfil || !perfil.activo) redirect("/inactivo");
  if (perfil.rol !== rol) redirect(RUTA_DE_ROL[perfil.rol]);
  return { user, perfil };
}
