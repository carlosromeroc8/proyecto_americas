import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configSupabase } from "./config";

// Cliente de Supabase para Server Components, Server Actions y Route Handlers.
// Se crea uno nuevo por petición.
export async function crearClienteServidor() {
  const { url, clave } = configSupabase();
  const almacen = await cookies();

  return createServerClient(url, clave, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(cookiesAGuardar) {
        try {
          cookiesAGuardar.forEach(({ name, value, options }) =>
            almacen.set(name, value, options),
          );
        } catch {
          // En un Server Component no se pueden escribir cookies; el proxy ya
          // refresca la sesión en cada petición, así que se puede ignorar.
        }
      },
    },
  });
}
