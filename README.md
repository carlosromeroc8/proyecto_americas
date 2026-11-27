# Banner Américas

Plataforma académica web para el colegio (grados 8 a 11): notas, actividades, material de estudio y eventos.
Stack: Next.js 16 + Supabase (PostgreSQL, Auth) + Vercel.

## Estado: Fase 1 (base)

- Tres roles: estudiante, profesor y administrador. Cada usuario tiene exactamente uno.
- Código de estudiante automático: `A00` + 6 dígitos aleatorios (ej. `A00483920`), único y fijo.
- Inicio de sesión con correo y contraseña; cada rol entra a su sección (`/estudiante`, `/profesor`, `/admin`).
- Desactivación lógica: un usuario inactivo no puede entrar, pero se conserva su historial.
- Seguridad por fila (RLS): cada usuario solo ve su perfil; el administrador activo ve y edita todos.

## Configuración

1. Crea `.env.local` con los datos de Supabase (*Project Settings → API*):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<id-del-proyecto>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<clave publishable (sb_publishable_…)>
   ```

2. En Supabase, abre **SQL Editor** y ejecuta cada archivo de `supabase/migrations/` en orden.
3. En **Authentication → Sign In / Providers**, desactiva *Allow new users to sign up*: las cuentas las crea el administrador.
4. Crea el primer usuario en **Authentication → Users → Add user** y conviértelo en administrador desde el SQL Editor:

   ```sql
   update public.perfiles set rol = 'administrador', nombres = 'Tu nombre'
   where id = (select id from auth.users where email = 'tu-correo@ejemplo.com');
   ```

## Comandos

| Comando | Para qué |
| --- | --- |
| `npm run dev` | App en http://localhost:3000 |
| `npm run test:db` | Prueba las migraciones en Postgres local (PGlite), sin Docker |
| `npm run build` | Compilación de producción |
| `npm run lint` | Revisión de estilo |
