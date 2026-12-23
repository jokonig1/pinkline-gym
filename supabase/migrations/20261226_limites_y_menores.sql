-- Límites contra abusos y autorización de menores de edad.
-- Se puede correr AHORA, antes de publicar: solo agrega, no borra ni cambia datos,
-- y la página que está en línea sigue funcionando igual. Se puede correr más de una vez.

-- 1) Quién autoriza a una alumna menor de 18 años, y cuándo lo hizo.
alter table public.alumnos add column if not exists apoderado_nombre      text;
alter table public.alumnos add column if not exists apoderado_telefono    text;
alter table public.alumnos add column if not exists apoderado_autoriza_at timestamptz;

-- 2) Contador de intentos, para frenar a quien insista demasiadas veces.
create table if not exists public.intentos (
  clave   text        primary key,
  inicio  timestamptz not null default now(),
  cuantos integer     not null default 1
);
alter table public.intentos enable row level security;

create or replace function public.contar_intento(p_clave text, p_segundos integer)
returns integer language plpgsql set search_path = '' as $$
declare n integer;
begin
  insert into public.intentos as i (clave) values (left(p_clave, 100))
  on conflict (clave) do update set
    cuantos = case when i.inicio < now() - make_interval(secs => p_segundos) then 1 else i.cuantos + 1 end,
    inicio  = case when i.inicio < now() - make_interval(secs => p_segundos) then now() else i.inicio end
  returning cuantos into n;
  if random() < 0.02 then
    delete from public.intentos where inicio < now() - interval '1 day';
  end if;
  return n;
end $$;
-- Solo la usa el servidor de la página.
revoke all on function public.contar_intento(text, integer) from public, anon, authenticated;
grant execute on function public.contar_intento(text, integer) to service_role;
grant select, insert, update, delete on public.intentos to service_role;

-- 3) Largo máximo de los textos, también dentro de la base. No revisa lo ya guardado
-- (not valid), solo lo que se escriba desde ahora.
do $$
declare r record;
begin
  for r in select * from (values
    ('alumnos', 'nombre', 200), ('alumnos', 'rut', 20), ('alumnos', 'telefono', 30), ('alumnos', 'email', 200),
    ('alumnos', 'direccion', 300), ('alumnos', 'contacto_emergencia', 200), ('alumnos', 'telefono_emergencia', 30),
    ('alumnos', 'objetivos', 1000), ('alumnos', 'restricciones_medicas', 1000), ('alumnos', 'plan', 100),
    ('alumnos', 'apoderado_nombre', 120), ('alumnos', 'apoderado_telefono', 30),
    ('alumno_horarios', 'invitado_nombre', 200), ('alumno_horarios', 'invitado_telefono', 30),
    ('alumno_horarios_excepciones', 'motivo', 500), ('asistencias', 'notas', 500),
    ('peso_alumno', 'notas', 500), ('pagos_alumnos', 'notas', 500), ('profiles', 'nombre', 200),
    ('rutinas_predefinidas', 'nombre', 200), ('rutinas_categorias', 'nombre', 50),
    ('sesiones_rutina', 'rutina_nombre', 200), ('sesiones_rutina', 'notas', 1000),
    ('ejercicios_catalogo', 'nombre', 200), ('traspasos_coach', 'motivo', 300),
    ('solicitudes_acceso', 'nombre', 120), ('solicitudes_acceso', 'email', 200), ('solicitudes_acceso', 'telefono', 30),
    ('comidas', 'nombre', 120), ('comidas', 'porcion', 60), ('dietas', 'nombre', 80), ('dietas', 'indicaciones', 1000)
  ) as t(tabla, columna, largo)
  loop
    if exists (select 1 from information_schema.columns c
               where c.table_schema = 'public' and c.table_name = r.tabla and c.column_name = r.columna
                 and c.data_type in ('text', 'character varying')) then
      execute format('alter table public.%I drop constraint if exists %I', r.tabla, r.tabla || '_' || r.columna || '_largo');
      execute format('alter table public.%I add constraint %I check (char_length(%I) <= %s) not valid',
                     r.tabla, r.tabla || '_' || r.columna || '_largo', r.columna, r.largo);
    end if;
  end loop;
end $$;

-- La interfaz de la base se entera de los cambios de inmediato.
notify pgrst, 'reload schema';

-- Resultado: tiene que decir "listo".
select case when count(*) >= 25 then 'listo' else 'faltan límites: ' || count(*) end as resultado
from pg_constraint where conname like '%\_largo' and connamespace = 'public'::regnamespace;
