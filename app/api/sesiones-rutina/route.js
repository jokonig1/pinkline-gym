import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { sesionRutinaSchema, parseBody } from '@/lib/schemas'
import { alumnaDeSesion, esCoachDeAlumna, puedeAccederAlumna, puedeAnotar, sinAcceso } from '@/lib/permisos'

export async function GET(req) {
  const { response, user, profile } = await requireAuth(['admin', 'coach', 'alumno'])
  if (response) return response

  const { searchParams } = new URL(req.url)
  const alumnoId     = searchParams.get('alumno_id')
  const rutinaNombre = searchParams.get('rutina_nombre')
  const fechaDesde   = searchParams.get('fecha_desde')
  const fechaHasta   = searchParams.get('fecha_hasta')
  const limit        = Math.min(parseInt(searchParams.get('limit') || '50'), 200)

  if (!alumnoId) return Response.json(rutinaNombre ? null : [])

  if (!(await puedeAccederAlumna(user, profile, alumnoId))) return sinAcceso()

  let query = supabaseAdmin
    .from('sesiones_rutina')
    .select('*')
    .eq('alumno_id', alumnoId)
    .order('fecha', { ascending: false })
    .order('created_at', { ascending: false })

  if (rutinaNombre) {
    const { data } = await query.eq('rutina_nombre', rutinaNombre).limit(1).maybeSingle()
    return Response.json(data)
  }

  if (fechaDesde) query = query.gte('fecha', fechaDesde)
  if (fechaHasta) query = query.lte('fecha', fechaHasta)

  const { data } = await query.limit(limit)
  return Response.json(data || [])
}

export async function POST(req) {
  const { response, user, profile } = await requireAuth(['admin', 'coach', 'alumno'])
  if (response) return response

  const { data: body, error: validationError } = parseBody(sesionRutinaSchema, await leerJson(req))
  if (validationError) return validationError

  // La alumna solo anota su propia rutina, en sus clases y con un coach que la atiende.
  if (profile.rol === 'alumno') {
    const propia = await alumnaDeSesion(user)
    if (!propia || propia.id !== body.alumno_id) return sinAcceso()
    if (body.coach_id || body.alumno_horario_id) {
      if (!(await esCoachDeAlumna(propia, body.coach_id, body.alumno_horario_id))) return sinAcceso()
    }
  } else if (!body.coach_id) {
    return Response.json({ error: 'Falta la coach' }, { status: 400 })
  } else if (!(await puedeAnotar(user, profile, body))) {
    return sinAcceso()
  }

  // Una sesión por alumno/clase/día — si ya existe, se actualiza en vez de duplicar.
  let existeQuery = supabaseAdmin
    .from('sesiones_rutina')
    .select('id, coach_id')
    .eq('fecha', body.fecha)
  // Si la alumna corrige lo que anotó una coach que la reemplazó, es la misma sesión.
  if (profile.rol !== 'alumno') existeQuery = existeQuery.eq('coach_id', body.coach_id)
  existeQuery = body.alumno_id ? existeQuery.eq('alumno_id', body.alumno_id) : existeQuery.is('alumno_id', null)
  if (body.alumno_horario_id) existeQuery = existeQuery.eq('alumno_horario_id', body.alumno_horario_id)
  else if (profile.rol === 'alumno') existeQuery = existeQuery.is('alumno_horario_id', null)
  const { data: existente } = await existeQuery.limit(1).maybeSingle()

  const fila = {
    alumno_id:             body.alumno_id,
    coach_id:              existente?.coach_id || body.coach_id,
    alumno_horario_id:     body.alumno_horario_id || null,
    fecha:                 body.fecha,
    rutina_nombre:         body.rutina_nombre,
    rutina_predefinida_id: body.rutina_predefinida_id || null,
    ejercicios:            body.ejercicios || [],
    notas:                 body.notas || null,
  }

  let result
  if (existente?.id) {
    const { data, error } = await supabaseAdmin
      .from('sesiones_rutina').update(fila).eq('id', existente.id).select().single()
    result = { data, error }
  } else {
    const { data, error } = await supabaseAdmin
      .from('sesiones_rutina').insert(fila).select().single()
    result = { data, error }
  }

  if (result.error) return Response.json({ error: 'Error al guardar la sesión' }, { status: 500 })
  return Response.json(result.data)
}
