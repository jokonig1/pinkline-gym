import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { alumnaDeSesion, puedeAccederAlumna, puedeEditarAlumna, sinAcceso } from '@/lib/permisos'
import { dietaSchema, uuid, parseBody } from '@/lib/schemas'

const COLUMNAS = 'nombre, indicaciones, meta_kcal, proteina_g, carbos_g, grasas_g, updated_at'

/**
 * De quién es la dieta: la alumna solo puede usar la suya (sale de la sesión).
 * El equipo indica ?alumno_id=X y se revisa que pueda verla o editarla.
 */
async function resolverAlumna(req, permiso) {
  const { response, user, profile } = await requireAuth(['admin', 'coach', 'alumno'])
  if (response) return { response }
  if (profile.rol === 'alumno') {
    const propia = await alumnaDeSesion(user)
    return propia ? { alumnoId: propia.id } : { response: sinAcceso() }
  }
  const id = uuid.safeParse(new URL(req.url).searchParams.get('alumno_id'))
  if (!id.success) return { response: Response.json({ error: 'Falta la alumna' }, { status: 400 }) }
  return (await permiso(user, profile, id.data)) ? { alumnoId: id.data } : { response: sinAcceso() }
}

/** GET — la dieta, o null si todavía no hay una. */
export async function GET(req) {
  const { response, alumnoId } = await resolverAlumna(req, puedeAccederAlumna)
  if (response) return response
  const { data, error } = await supabaseAdmin.from('dietas').select(COLUMNAS).eq('alumno_id', alumnoId).maybeSingle()
  if (error) return Response.json({ error: 'No pudimos cargar la dieta.' }, { status: 500 })
  return Response.json(data)
}

/** PUT — guarda la dieta y la meta diaria. La edita la alumna, su coach o la administración. */
export async function PUT(req) {
  const { response, alumnoId } = await resolverAlumna(req, puedeEditarAlumna)
  if (response) return response
  const { data: body, error: validationError } = parseBody(dietaSchema, await leerJson(req))
  if (validationError) return validationError
  const { data, error } = await supabaseAdmin
    .from('dietas')
    .upsert({ ...body, alumno_id: alumnoId, updated_at: new Date().toISOString() }, { onConflict: 'alumno_id' })
    .select(COLUMNAS).single()
  if (error) return Response.json({ error: 'No pudimos guardar la dieta. Intenta de nuevo.' }, { status: 500 })
  return Response.json(data)
}
