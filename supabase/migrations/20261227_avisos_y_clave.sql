-- Avisos en el celular de la administración cuando alguien pide acceso, y contraseña
-- que la alumna crea al pedirlo.
-- Revisar y correr a mano en el SQL Editor de Supabase. Solo agrega: no borra ni
-- cambia datos. Se puede correr más de una vez.

-- 1) Celulares que activaron los avisos. Si se borra la cuenta, se borran con ella.
create table if not exists public.avisos_celulares (
  endpoint   text        primary key check (char_length(endpoint) <= 1000),
  user_id    uuid        not null references public.profiles(id) on delete cascade,
  p256dh     text        not null check (char_length(p256dh) <= 200),
  auth       text        not null check (char_length(auth) <= 100),
  visto_at   timestamptz not null default now()
);
create index if not exists avisos_celulares_user_idx on public.avisos_celulares (user_id);

-- 2) Las claves con que la página firma los avisos. Una sola fila: la crea el
-- servidor la primera vez. Si se borra, todos los celulares deben activar de nuevo.
create table if not exists public.avisos_claves (
  id      integer primary key default 1 check (id = 1),
  publica text    not null,
  privada text    not null
);

-- Sin políticas: nadie las lee desde el navegador, solo el servidor de la página.
alter table public.avisos_celulares enable row level security;
alter table public.avisos_claves    enable row level security;
revoke all on public.avisos_celulares, public.avisos_claves from anon, authenticated;
grant select, insert, update, delete on public.avisos_celulares, public.avisos_claves to service_role;

-- 3) La contraseña que la alumna eligió al pedir acceso, cifrada (bcrypt): no se puede
-- leer. Se borra al aceptar o rechazar la solicitud.
alter table public.solicitudes_acceso add column if not exists clave_hash text;
alter table public.solicitudes_acceso drop constraint if exists solicitudes_acceso_clave_hash_largo;
alter table public.solicitudes_acceso add constraint solicitudes_acceso_clave_hash_largo
  check (char_length(clave_hash) <= 100);

-- La interfaz de la base se entera de los cambios de inmediato.
notify pgrst, 'reload schema';

-- Resultado: tiene que decir "listo".
select case when
  (select count(*) from pg_class where relnamespace = 'public'::regnamespace
     and relname in ('avisos_celulares', 'avisos_claves') and relrowsecurity) = 2
  and exists (select 1 from information_schema.columns where table_schema = 'public'
     and table_name = 'solicitudes_acceso' and column_name = 'clave_hash')
then 'listo' else 'falta algo' end as resultado;
