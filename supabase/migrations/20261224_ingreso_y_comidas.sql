-- Ingreso con aprobación, datos de la alumna, comidas y dieta.
-- Revisar y correr a mano en el SQL Editor de Supabase ANTES de usar los paneles
-- nuevos. Solo agrega: no borra ni cambia datos. Se puede correr más de una vez.

-- 1) Solicitudes de acceso. La persona pide entrar y la administradora acepta.
-- El enlace para crear la contraseña se guarda cifrado (hash) y vence.
create table if not exists public.solicitudes_acceso (
  id            uuid        default gen_random_uuid() primary key,
  nombre        text        not null,
  email         text        not null,
  telefono      text,
  estado        text        not null default 'pendiente'
                            check (estado in ('pendiente', 'aceptada', 'rechazada')),
  alumno_id     uuid        references public.alumnos(id) on delete cascade,
  token_hash    text        unique,
  token_vence   timestamptz,
  created_at    timestamptz not null default now(),
  respondida_at timestamptz
);
create index if not exists solicitudes_acceso_estado_idx on public.solicitudes_acceso (estado, created_at desc);

-- 2) Datos que completa la alumna al entrar por primera vez.
alter table public.alumnos add column if not exists datos_completados_at    timestamptz;
alter table public.alumnos add column if not exists consentimiento_salud_at timestamptz;

-- 3) Comidas del día. Los valores son por porción; cantidad = número de porciones.
create table if not exists public.comidas (
  id         uuid         default gen_random_uuid() primary key,
  alumno_id  uuid         not null references public.alumnos(id) on delete cascade,
  fecha      date         not null,
  momento    text         not null
                          check (momento in ('desayuno', 'almuerzo', 'once', 'cena', 'colacion')),
  nombre     text         not null,
  porcion    text,
  cantidad   numeric(5,2) not null default 1 check (cantidad > 0),
  kcal       numeric(6,1) not null check (kcal >= 0),
  proteina_g numeric(5,1) not null default 0 check (proteina_g >= 0),
  carbos_g   numeric(5,1) not null default 0 check (carbos_g >= 0),
  grasas_g   numeric(5,1) not null default 0 check (grasas_g >= 0),
  created_at timestamptz  not null default now()
);
create index if not exists comidas_alumno_fecha_idx on public.comidas (alumno_id, fecha desc);

-- 4) La dieta que sigue cada alumna y su meta diaria.
create table if not exists public.dietas (
  alumno_id    uuid        primary key references public.alumnos(id) on delete cascade,
  nombre       text,
  indicaciones text,
  meta_kcal    integer,
  proteina_g   integer,
  carbos_g     integer,
  grasas_g     integer,
  updated_at   timestamptz not null default now()
);

-- 5) Una alumna sin coach asignado, o en un día sin clase, también puede anotar su rutina.
alter table public.sesiones_rutina alter column coach_id drop not null;

-- 6) Sin políticas a propósito: a estas tablas solo entra el servidor, que revisa
-- los permisos en cada ruta. Desde el navegador no se pueden leer ni cambiar.
alter table public.solicitudes_acceso enable row level security;
alter table public.comidas            enable row level security;
alter table public.dietas             enable row level security;
