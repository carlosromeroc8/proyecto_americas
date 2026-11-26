-- Banner Américas · Fase 1: roles, perfiles y código de estudiante
--
-- Cada usuario de Supabase Auth (auth.users) tiene exactamente un perfil con un rol.
-- Los estudiantes reciben un código único con formato A00 + 6 dígitos aleatorios (ej. A00483920).
-- El registro público queda deshabilitado: los usuarios los crea el administrador.

-- ─── Tipos ───────────────────────────────────────────────────────────────────

create type public.rol_usuario as enum ('estudiante', 'profesor', 'administrador');

-- ─── Tabla de perfiles ───────────────────────────────────────────────────────

create table public.perfiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  rol                public.rol_usuario not null default 'estudiante',
  nombres            text not null default '',
  apellidos          text not null default '',
  codigo_estudiante  text unique,
  grado              smallint,
  activo             boolean not null default true,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),

  constraint codigo_formato check (codigo_estudiante ~ '^A00[0-9]{6}$'),
  constraint grado_valido   check (grado between 8 and 11),
  -- Solo los estudiantes tienen código y grado; todo estudiante tiene código.
  constraint codigo_solo_estudiantes check (
    (rol = 'estudiante' and codigo_estudiante is not null)
    or (rol <> 'estudiante' and codigo_estudiante is null)
  ),
  constraint grado_solo_estudiantes check (rol = 'estudiante' or grado is null)
);

comment on table public.perfiles is 'Un perfil por usuario: rol, nombre, código de estudiante y estado.';
comment on column public.perfiles.activo is 'Desactivación lógica: false bloquea el acceso pero conserva el historial.';

-- ─── Código de estudiante ────────────────────────────────────────────────────

create function public.generar_codigo_estudiante()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  candidato text;
begin
  loop
    candidato := 'A00' || lpad(floor(random() * 1000000)::int::text, 6, '0');
    exit when not exists (
      select 1 from public.perfiles where codigo_estudiante = candidato
    );
  end loop;
  return candidato;
end;
$$;

-- Asigna el código al volverse estudiante, lo quita al dejar de serlo,
-- impide cambiarlo por otro y actualiza la fecha de modificación.
-- security definer: el administrador puede pasar a alguien a estudiante sin tener
-- permiso directo sobre generar_codigo_estudiante().
create function public.perfiles_antes_de_guardar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.rol = 'estudiante' then
    if tg_op = 'UPDATE' and old.codigo_estudiante is not null then
      new.codigo_estudiante := old.codigo_estudiante;  -- el código no cambia nunca
    elsif new.codigo_estudiante is null then
      new.codigo_estudiante := public.generar_codigo_estudiante();
    end if;
  else
    new.codigo_estudiante := null;
    new.grado := null;
  end if;

  if tg_op = 'UPDATE' then
    new.actualizado_en := now();
  end if;
  return new;
end;
$$;

create trigger perfiles_antes_de_guardar
  before insert or update on public.perfiles
  for each row execute function public.perfiles_antes_de_guardar();

-- ─── Perfil automático al crear un usuario en Auth ───────────────────────────
-- El rol se lee de raw_app_meta_data, que solo puede escribir el servidor
-- (service role o el panel de Supabase). Así nadie puede darse rol de administrador.
-- El nombre sí puede venir de raw_user_meta_data.

create function public.crear_perfil_de_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rol_pedido text := new.raw_app_meta_data ->> 'rol';
begin
  insert into public.perfiles (id, rol, nombres, apellidos, grado)
  values (
    new.id,
    case
      when rol_pedido in ('estudiante', 'profesor', 'administrador')
        then rol_pedido::public.rol_usuario
      else 'estudiante'
    end,
    coalesce(new.raw_user_meta_data ->> 'nombres', ''),
    coalesce(new.raw_user_meta_data ->> 'apellidos', ''),
    nullif(new.raw_app_meta_data ->> 'grado', '')::smallint
  );
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil_de_usuario();

-- ─── Funciones de ayuda para las políticas ───────────────────────────────────
-- security definer evita la recursión de RLS al consultar perfiles desde una política.

create function public.rol_actual()
returns public.rol_usuario
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.perfiles where id = auth.uid() and activo
$$;

create function public.es_administrador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.rol_actual() = 'administrador', false)
$$;

-- ─── Seguridad por fila (RLS) ────────────────────────────────────────────────

alter table public.perfiles enable row level security;

-- Cada usuario ve su propio perfil (también si está inactivo, para mostrarle el aviso).
create policy "ver mi perfil"
  on public.perfiles for select
  to authenticated
  using (id = auth.uid());

-- El administrador activo ve y edita todos los perfiles.
create policy "administrador ve perfiles"
  on public.perfiles for select
  to authenticated
  using (public.es_administrador());

create policy "administrador edita perfiles"
  on public.perfiles for update
  to authenticated
  using (public.es_administrador())
  with check (public.es_administrador());

-- Nadie inserta ni borra perfiles desde la app: se crean con el trigger de Auth
-- y se desactivan con activo = false (desactivación lógica).

revoke all on function public.generar_codigo_estudiante() from public, anon, authenticated;
revoke all on function public.crear_perfil_de_usuario() from public, anon, authenticated;
grant execute on function public.rol_actual() to authenticated;
grant execute on function public.es_administrador() to authenticated;
