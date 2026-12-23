-- Cierra dos puertas que quedan abiertas aunque las API routes estén bien.
-- Revisar y correr a mano en el SQL Editor de Supabase. No borra datos.

-- 1) El rol ya no sale de los datos que manda quien se registra.
-- Antes: el trigger copiaba raw_user_meta_data->>'rol'. Ese campo lo escribe el
-- propio usuario al registrarse, así que si el registro público está habilitado,
-- cualquiera podía crearse una cuenta con rol 'admin'.
-- Ahora: toda cuenta nueva parte como 'alumno'. /api/crear-coach sigue
-- funcionando igual, porque después asigna rol 'coach' con la clave del servidor.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nombre, email, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)),
    new.email,
    'alumno'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 2) El catálogo de ejercicios se podía leer, cambiar y borrar sin iniciar sesión
-- (USING (true) para todos). La app solo lo usa a través de /api/ejercicios, con
-- la clave del servidor, así que no necesita ninguna política pública.
drop policy if exists "coaches_leen_y_agregan_ejercicios" on public.ejercicios_catalogo;

-- 3) Solo lectura: revisa que en esta lista estén únicamente personas del equipo.
select nombre, email, rol, created_at
from public.profiles
where rol <> 'alumno'
order by created_at;
