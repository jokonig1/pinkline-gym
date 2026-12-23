import { supabaseAdmin } from '@/lib/supabase/admin'
import { coachTieneAccesoAlumno } from '@/lib/traspasos'

/**
 * Permisos sobre los datos de una alumna.
 *
 * Las API routes usan supabaseAdmin, que se salta las políticas RLS: el único
 * control de quién ve qué es el que se hace acá. Nunca confiar en el email o
 * alumno_id que manda el navegador para saber quién está preguntando.
 */

export function sinAcceso() {
  return Response.json({ error: 'No tienes acceso a estos datos' }, { status: 403 })
}

/** Ficha de la alumna dueña de la sesión (se vincula por el email de su cuenta), o null. */
export async function alumnaDeSesion(user, columnas = 'id, email, coach_id') {
  const email = user?.email?.trim().toLowerCase()
  if (!email) return null

  const { data, error } = await supabaseAdmin
    .from('alumnos')
    .select(columnas)
    .ilike('email', email)
  if (error) console.error('Error al buscar la ficha de la sesión:', error.message)

  // ilike trata "_" y "%" como comodines: quedarse solo con la coincidencia exacta.
  const propias = (data || []).filter(a => a.email?.trim().toLowerCase() === email)
  return propias.length === 1 ? propias[0] : null
}

/**
 * ¿Puede esta sesión acceder a los datos de esta alumna?
 * Admin: a todas. Coach: a las suyas o a las que cubre hoy. Alumna: solo a los propios.
 */
export async function puedeAccederAlumna(user, profile, alumnoId) {
  if (!alumnoId) return false
  if (profile.rol === 'admin') return true

  if (profile.rol === 'alumno') {
    const propia = await alumnaDeSesion(user)
    return propia?.id === alumnoId
  }

  if (profile.rol === 'coach') {
    const { data: alumno } = await supabaseAdmin
      .from('alumnos')
      .select('id, coach_id')
      .eq('id', alumnoId)
      .maybeSingle()
    return !!alumno && coachTieneAccesoAlumno(user.id, alumno)
  }

  return false
}

/**
 * ¿Puede esta sesión cambiar los datos de esta alumna? Admin: a todas. Coach: solo
 * a las suyas (cubrir a otra coach deja ver, no editar). Alumna: los propios.
 */
export async function puedeEditarAlumna(user, profile, alumnoId) {
  if (profile.rol !== 'coach') return puedeAccederAlumna(user, profile, alumnoId)
  const { data } = await supabaseAdmin.from('alumnos').select('coach_id').eq('id', alumnoId).maybeSingle()
  return data?.coach_id === user.id
}

/** ¿Puede esta sesión usar las cosas (rutinas, traspasos, asistencias) de este coach? Coach: solo las propias. */
export function esSuyo(user, profile, coachId) {
  return profile.rol === 'admin' || (!!coachId && coachId === user.id)
}

/** Alumnas de la lista que NO son de este coach (vacía si todas son suyas). */
export async function alumnasAjenas(coachId, alumnoIds) {
  const { data } = await supabaseAdmin.from('alumnos').select('id').in('id', alumnoIds).eq('coach_id', coachId)
  const propias = new Set((data || []).map(a => a.id))
  return alumnoIds.filter(id => !propias.has(id))
}

/** ¿Es una persona del equipo que puede recibir alumnas o clases? */
export async function esDelEquipo(id) {
  const { data } = await supabaseAdmin.from('profiles').select('rol, activo').eq('id', id).maybeSingle()
  return ['admin', 'coach'].includes(data?.rol) && data.activo !== false
}

/** ¿Todas estas categorías de rutinas son de este coach? */
export async function categoriasDeCoach(coachId, categoriaIds) {
  if (!categoriaIds?.length) return true
  const { data } = await supabaseAdmin.from('rutinas_categorias').select('id').in('id', categoriaIds).eq('coach_id', coachId)
  return new Set((data || []).map(c => c.id)).size === new Set(categoriaIds).size
}

/**
 * Clase que esta sesión puede manejar (asistencia, rutina, mover, cancelar), o null.
 * Admin: todas. Coach: las suyas, o las que cubre por un traspaso en alguna de esas
 * fechas. Igual que en el calendario, un traspaso de esa alumna manda sobre uno general.
 */
export async function claseQueManeja(user, profile, horarioId, fechas) {
  const { data: clase } = await supabaseAdmin
    .from('alumno_horarios').select('id, alumno_id, coach_id').eq('id', horarioId).maybeSingle()
  if (!clase) return null
  if (esSuyo(user, profile, clase.coach_id)) return clase
  if (!clase.coach_id) return null

  const { data } = await supabaseAdmin
    .from('traspasos_coach')
    .select('alumno_id, coach_destino_id, fecha_desde, fecha_hasta')
    .eq('coach_origen_id', clase.coach_id)
  const cubre = fechas.filter(Boolean).some(f => {
    const vigentes   = (data || []).filter(t => t.fecha_desde <= f && t.fecha_hasta >= f)
    const especificos = clase.alumno_id ? vigentes.filter(t => t.alumno_id === clase.alumno_id) : []
    const mandan     = especificos.length ? especificos : vigentes.filter(t => t.alumno_id === null)
    return mandan.some(t => t.coach_destino_id === user.id)
  })
  return cubre ? clase : null
}

/**
 * ¿Puede este coach anotar a su nombre la asistencia o la rutina de esta clase o alumna?
 * `body`: { coach_id, alumno_id, alumno_horario_id, fecha }. Admin: siempre.
 */
export async function puedeAnotar(user, profile, body) {
  if (profile.rol === 'admin') return true
  if (!esSuyo(user, profile, body.coach_id)) return false
  if (!body.alumno_horario_id) return puedeAccederAlumna(user, profile, body.alumno_id)
  const clase = await claseQueManeja(user, profile, body.alumno_horario_id, [body.fecha])
  return !!clase && (clase.alumno_id || null) === (body.alumno_id || null)
}

/**
 * ¿Es este coach uno de los que atienden a la alumna? (el asignado o el de
 * alguna de sus clases activas). Con horarioId, además exige que esa clase sea suya.
 */
export async function esCoachDeAlumna(alumna, coachId, horarioId = null) {
  const { data } = await supabaseAdmin
    .from('alumno_horarios')
    .select('id, coach_id')
    .eq('alumno_id', alumna.id)
    .eq('activo', true)

  const horarios = data || []
  if (horarioId && !horarios.some(h => h.id === horarioId)) return false
  return alumna.coach_id === coachId || horarios.some(h => h.coach_id === coachId)
}
