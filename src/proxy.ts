import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { configSupabase } from "@/lib/supabase/config";

const RUTAS_PROTEGIDAS = ["/estudiante", "/profesor", "/admin"];

// Refresca la sesión de Supabase en cada petición y manda al login
// a quien entre a una zona protegida sin sesión.
// El control por rol se hace en cada sección (src/lib/sesion.ts), con el perfil real.
export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  const { url, clave } = configSupabase();

  const supabase = createServerClient(url, clave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesAGuardar, cabeceras) {
        cookiesAGuardar.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        cookiesAGuardar.forEach(({ name, value, options }) =>
          respuesta.cookies.set(name, value, options),
        );
        Object.entries(cabeceras).forEach(([k, v]) => respuesta.headers.set(k, v));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const ruta = request.nextUrl.pathname;
  const esProtegida = RUTAS_PROTEGIDAS.some((r) => ruta === r || ruta.startsWith(`${r}/`));

  if (!user && esProtegida) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    return NextResponse.redirect(login);
  }

  return respuesta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
