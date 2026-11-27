-- Banner Américas · Fase 1: permisos explícitos sobre perfiles
--
-- Los proyectos nuevos de Supabase no dan permisos automáticos sobre las tablas
-- a los roles de la API. Sin esto, un usuario con sesión recibe
-- "permission denied for table perfiles". RLS sigue decidiendo qué filas ve cada uno.

grant usage on schema public to authenticated;
grant select, update on table public.perfiles to authenticated;

-- Los visitantes sin sesión no tienen nada que hacer con los perfiles.
revoke all on table public.perfiles from anon;
