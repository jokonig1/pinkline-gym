-- Cada coach cambia solo lo suyo, también si se salta la app y le escribe directo a la base.
-- Revisar y correr a mano en el SQL Editor de Supabase AL PUBLICAR la versión nueva:
-- el panel antiguo de coaches escribe directo en estas tablas y dejaría de guardar.
-- No borra datos. Se puede correr más de una vez.

-- 1) Lo que la app nueva solo cambia por el servidor, la coach desde el navegador solo lo lee.
-- El caso más serio era traspasos_coach: permitía traspasarse a sí misma las alumnas de otra.
drop policy if exists "involucrados_ven_y_gestionan" on public.traspasos_coach;
drop policy if exists "involucrados_ven" on public.traspasos_coach;
create policy "involucrados_ven" on public.traspasos_coach
  for select using (coach_origen_id = auth.uid() or coach_destino_id = auth.uid());

drop policy if exists "coach_manage_alumnos" on public.alumnos;
drop policy if exists "coach_ve_sus_alumnos" on public.alumnos;
create policy "coach_ve_sus_alumnos" on public.alumnos
  for select using (coach_id = auth.uid());

drop policy if exists "coach_manage_asistencias" on public.asistencias;
drop policy if exists "coach_ve_sus_asistencias" on public.asistencias;
create policy "coach_ve_sus_asistencias" on public.asistencias
  for select using (coach_id = auth.uid());

drop policy if exists "coach_manage_sesiones" on public.sesiones_rutina;
drop policy if exists "coach_ve_sus_sesiones" on public.sesiones_rutina;
create policy "coach_ve_sus_sesiones" on public.sesiones_rutina
  for select using (coach_id = auth.uid());

-- 2) Clases: agrega y cambia las propias, y solo para alumnas suyas o invitadas.
-- Desactivar una clase propia siempre se puede.
drop policy if exists "coach_manage_alumno_horarios" on public.alumno_horarios;
drop policy if exists "coach_gestiona_sus_clases" on public.alumno_horarios;
create policy "coach_gestiona_sus_clases" on public.alumno_horarios
  for all using (coach_id = auth.uid())
  with check (
    coach_id = auth.uid()
    and (
      activo = false
      or alumno_id is null
      or exists (select 1 from public.alumnos a where a.id = alumno_id and a.coach_id = auth.uid())
    )
  );

-- 3) Solo lectura: permisos que quedan en estas tablas. Si aparece alguno de coaches que no
-- esté creado arriba y diga ALL, INSERT, UPDATE o DELETE, hay que revisarlo.
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('alumnos', 'alumno_horarios', 'asistencias', 'sesiones_rutina', 'traspasos_coach')
order by tablename, policyname;
