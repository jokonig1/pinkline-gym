import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { alumnaDeSesion, categoriasDeCoach, esCoachDeAlumna, esSuyo, sinAcceso } from '@/lib/permisos'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { crearRutinaSchema, parseBody } from '@/lib/schemas'

export async function GET(req) {
  const { response, user, profile } = await requireAuth(['admin', 'coach', 'alumno'])
  if (response) return response

  const { searchParams } = new URL(req.url)
  const coachId = searchParams.get('coach_id')
  if (!coachId) return Response.json([])

  // La alumna solo ve las rutinas de los coaches que la atienden.
  if (profile.rol === 'alumno') {
    const propia = await alumnaDeSesion(user)
    if (!propia || !(await esCoachDeAlumna(propia, coachId))) return sinAcceso()
  } else if (!esSuyo(user, profile, coachId)) return sinAcceso()

  const { data } = await supabaseAdmin
    .from('rutinas_predefinidas')
    .select('*')
    .eq('coach_id', coachId)
    .eq('activo', true)
    .order('orden')
    .order('created_at')

  const rutinas = data || []
  const ids = rutinas.map(r => r.id)

  let asignaciones = []
  if (ids.length > 0) {
    const { data: asig } = await supabaseAdmin
      .from('rutinas_predefinidas_categorias')
      .select('rutina_id, categoria_id')
      .in('rutina_id', ids)
    asignaciones = asig || []
  }

  const categoriasPorRutina = {}
  asignaciones.forEach(a => {
    if (!categoriasPorRutina[a.rutina_id]) categoriasPorRutina[a.rutina_id] = []
    categoriasPorRutina[a.rutina_id].push(a.categoria_id)
  })

  return Response.json(rutinas.map(r => ({ ...r, categoria_ids: categoriasPorRutina[r.id] || [] })))
}

export async function POST(req) {
  const { response, user, profile } = await requireAuth(['admin', 'coach', 'alumno'])
  if (response) return response

  const { data: body, error: validationError } = parseBody(crearRutinaSchema, await leerJson(req))
  if (validationError) return validationError

  if (profile.rol === 'alumno') {
    const propia = await alumnaDeSesion(user)
    if (!propia || !(await esCoachDeAlumna(propia, body.coach_id))) return sinAcceso()
  } else if (!esSuyo(user, profile, body.coach_id)) return sinAcceso()
  if (!(await categoriasDeCoach(body.coach_id, body.categoria_ids))) return sinAcceso()

  const { data, error } = await supabaseAdmin
    .from('rutinas_predefinidas')
    .insert({
      coach_id:   body.coach_id,
      nombre:     body.nombre,
      ejercicios: body.ejercicios,
      orden:      body.orden ?? 0,
    })
    .select()
    .single()

  if (error) return Response.json({ error: 'Error al crear la rutina' }, { status: 500 })

  const categoriaIds = body.categoria_ids || []
  if (categoriaIds.length > 0) {
    await supabaseAdmin
      .from('rutinas_predefinidas_categorias')
      .insert(categoriaIds.map(categoria_id => ({ rutina_id: data.id, categoria_id })))
  }

  return Response.json({ ...data, categoria_ids: categoriaIds })
}
