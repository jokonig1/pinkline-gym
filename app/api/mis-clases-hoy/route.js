import { requireAuth } from '@/lib/auth'
import { esSuyo, sinAcceso } from '@/lib/permisos'
import { supabaseAdmin } from '@/lib/supabase/admin'

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']

/**
 * GET /api/mis-clases-hoy?coach_id=UUID
 * Devuelve las clases de hoy para el coach (horarios fijos + excepciones movidas a hoy).
 * También incluye asistencias ya registradas para hoy.
 */
export async function GET(req) {
  const { response, user, profile } = await requireAuth(['admin', 'coach'])
  if (response) return response
  const { searchParams } = new URL(req.url)
  const coachId = searchParams.get('coach_id')
  if (!coachId) return Response.json({ error: 'coach_id requerido' }, { status: 400 })
  if (!esSuyo(user, profile, coachId)) return sinAcceso()

  // Fecha de HOY en la zona horaria de Chile, no la del servidor (Vercel corre
  // en UTC: de noche en Chile, UTC ya está en el día siguiente, y calcular
  // "hoy" con new Date().getDay()/.getDate() sin forzar la zona da el día
  // equivocado durante esas horas).
  const fechaHoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date())
  const [añoHoy, mesHoy, diaNumHoy] = fechaHoy.split('-').map(Number)
  const diaHoy = DIAS[new Date(añoHoy, mesHoy - 1, diaNumHoy).getDay()]

  // 0. Traspasos activos hoy que me involucran (como origen o destino)
  const { data: traspasosHoy } = await supabaseAdmin
    .from('traspasos_coach')
    .select('*')
    .lte('fecha_desde', fechaHoy)
    .gte('fecha_hasta', fechaHoy)
    .or(`coach_origen_id.eq.${coachId},coach_destino_id.eq.${coachId}`)

  // Coaches "origen" cuyas clases hoy me toca cubrir a mí (total o parcialmente).
  const origenesQueCubro = [...new Set(
    (traspasosHoy || []).filter(t => t.coach_destino_id === coachId).map(t => t.coach_origen_id)
  )]
  const coachIdsVer = [...new Set([coachId, ...origenesQueCubro])]

  // Resuelve, para un horario dado, qué coach lo ve efectivamente hoy: un
  // traspaso acotado a ESE alumno manda sobre uno general del mismo coach origen.
  function coachEfectivo(h) {
    const especifico = (traspasosHoy || []).find(
      t => t.coach_origen_id === h.coach_id && t.alumno_id === h.alumno_id
    )
    if (especifico) return especifico.coach_destino_id
    const general = (traspasosHoy || []).find(
      t => t.coach_origen_id === h.coach_id && t.alumno_id === null
    )
    if (general) return general.coach_destino_id
    return h.coach_id
  }

  // 1. Horarios fijos de hoy (los míos + los de quien cubro), filtrados a los
  // que efectivamente me corresponden a mí una vez resuelta la cobertura.
  const { data: horariosCandidatos } = await supabaseAdmin
    .from('alumno_horarios')
    .select('*, alumno:alumno_id(id, nombre, plan), coach:coach_id(id, nombre)')
    .in('coach_id', coachIdsVer)
    .eq('dia', diaHoy)
    .eq('activo', true)
    .or(`fecha.is.null,fecha.eq.${fechaHoy}`)
    .order('hora')

  const horariosActivos = (horariosCandidatos || []).filter(h => coachEfectivo(h) === coachId)
  const horarioIds      = horariosActivos.map(h => h.id)

  // 2. Excepciones que afectan estos horarios HOY (cancelados o movidos)
  const { data: excepciones } = horarioIds.length > 0
    ? await supabaseAdmin
        .from('alumno_horarios_excepciones')
        .select('*')
        .in('alumno_horario_id', horarioIds)
        .eq('fecha_original', fechaHoy)
    : { data: [] }

  // 3. Clases de otros días movidas a hoy, para quien las atiende hoy
  const { data: movidasHoy } = await supabaseAdmin
    .from('alumno_horarios_excepciones')
    .select('*, horario:alumno_horario_id(*, alumno:alumno_id(id, nombre, plan), coach:coach_id(id, nombre))')
    .eq('fecha_nueva', fechaHoy)
    .eq('cancelado', false)

  // 4. Asistencias ya registradas para hoy en este coach
  const { data: asistencias } = await supabaseAdmin
    .from('asistencias')
    .select('*')
    .eq('coach_id', coachId)
    .eq('fecha', fechaHoy)

  return Response.json({
    horarios:    horariosActivos,
    excepciones: excepciones || [],
    movidasHoy:  (movidasHoy || []).filter(m => m.horario?.activo && coachEfectivo(m.horario) === coachId),
    asistencias: asistencias || [],
    fechaHoy,
    diaHoy,
  })
}
