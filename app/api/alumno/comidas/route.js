import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { alumnaDeSesion, puedeAccederAlumna, sinAcceso } from '@/lib/permisos'
import { cantidadComidaSchema, comidasSchema, fecha as fechaSchema, uuid, parseBody } from '@/lib/schemas'

const COLUMNAS = 'id, fecha, momento, nombre, porcion, cantidad, kcal, proteina_g, carbos_g, grasas_g'

// Solo la alumna anota y cambia sus comidas: sale siempre de la sesión, nunca del pedido.
async function sesionAlumna() {
  const { response, user } = await requireAuth(['alumno'])
  if (response) return { response }
  const alumna = await alumnaDeSesion(user)
  return alumna ? { alumna } : { response: sinAcceso() }
}
const MAX_POR_DIA = 60
const falla = () => Response.json({ error: 'No pudimos guardar tu comida. Intenta de nuevo.' }, { status: 500 })

// El equipo puede mirar las comidas de las alumnas que atiende, sin cambiarlas.
async function alumnaAVer(alumnoId) {
  const { response, user, profile } = await requireAuth(['admin', 'coach', 'alumno'])
  if (response) return { response }
  if (profile.rol === 'alumno') return sesionAlumna()
  const id = uuid.safeParse(alumnoId)
  if (!id.success) return { response: Response.json({ error: 'Falta la alumna' }, { status: 400 }) }
  return (await puedeAccederAlumna(user, profile, id.data)) ? { alumna: { id: id.data } } : { response: sinAcceso() }
}

/**
 * GET ?fecha=YYYY-MM-DD → comidas del día. GET ?recientes=1 → los alimentos que más usa.
 * El equipo agrega ?alumno_id=X.
 */
export async function GET(req) {
  const { searchParams } = new URL(req.url)
  const { response, alumna } = await alumnaAVer(searchParams.get('alumno_id'))
  if (response) return response
  const consulta = supabaseAdmin.from('comidas').select(COLUMNAS).eq('alumno_id', alumna.id)

  if (searchParams.get('recientes')) {
    const { data } = await consulta.order('fecha', { ascending: false }).limit(200)
    const usos = new Map()
    for (const { nombre, porcion, kcal, proteina_g, carbos_g, grasas_g } of data || []) {
      const x = usos.get(nombre)
      if (x) x.veces++
      else usos.set(nombre, { veces: 1, alimento: { nombre, porcion, kcal, proteina_g, carbos_g, grasas_g } })
    }
    return Response.json([...usos.values()].sort((a, b) => b.veces - a.veces).slice(0, 12).map(x => x.alimento))
  }

  const dia = fechaSchema.safeParse(searchParams.get('fecha'))
  if (!dia.success) return Response.json({ error: 'Fecha inválida' }, { status: 400 })
  const { data, error } = await consulta.eq('fecha', dia.data).order('created_at')
  if (error) return Response.json({ error: 'No pudimos cargar las comidas.' }, { status: 500 })
  return Response.json(data)
}

/** POST [comida, …] — agrega una o varias (para repetir un día anterior). */
export async function POST(req) {
  const { response, alumna } = await sesionAlumna()
  if (response) return response
  const { data: body, error: validationError } = parseBody(comidasSchema, await leerJson(req))
  if (validationError) return validationError
  const dias = [...new Set(body.map(c => c.fecha))]
  const { data: ya, error: e1 } = await supabaseAdmin
    .from('comidas').select('id').eq('alumno_id', alumna.id).in('fecha', dias).limit(MAX_POR_DIA)
  if (e1) return falla()
  if (ya.length + body.length > MAX_POR_DIA) {
    return Response.json({ error: 'Ya anotaste muchas comidas ese día. Borra alguna para agregar otra.' }, { status: 400 })
  }
  const { data, error } = await supabaseAdmin
    .from('comidas').insert(body.map(c => ({ ...c, alumno_id: alumna.id }))).select(COLUMNAS)
  return error ? falla() : Response.json(data)
}

/** PATCH { id, cantidad } */
export async function PATCH(req) {
  const { response, alumna } = await sesionAlumna()
  if (response) return response
  const { data: body, error: validationError } = parseBody(cantidadComidaSchema, await leerJson(req))
  if (validationError) return validationError
  const { data, error } = await supabaseAdmin
    .from('comidas').update({ cantidad: body.cantidad })
    .eq('id', body.id).eq('alumno_id', alumna.id).select(COLUMNAS).maybeSingle()
  if (error) return falla()
  return data ? Response.json(data) : Response.json({ error: 'No encontramos esa comida.' }, { status: 404 })
}

/** DELETE ?id=… */
export async function DELETE(req) {
  const { response, alumna } = await sesionAlumna()
  if (response) return response
  const id = uuid.safeParse(new URL(req.url).searchParams.get('id'))
  if (!id.success) return Response.json({ error: 'ID inválido' }, { status: 400 })
  const { data, error } = await supabaseAdmin
    .from('comidas').delete().eq('id', id.data).eq('alumno_id', alumna.id).select('id').maybeSingle()
  if (error) return falla()
  return data ? Response.json({ ok: true }) : Response.json({ error: 'No encontramos esa comida.' }, { status: 404 })
}
