import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { cuentasPorEmail, fichasPorEmail, nuevoToken } from '@/lib/acceso'
import { enlaceAccesoSchema, parseBody } from '@/lib/schemas'

/**
 * POST /api/admin/enlace-acceso — enlace nuevo para que una alumna cree su
 * contraseña, o la cambie si la olvidó. Los enlaces anteriores dejan de servir.
 */
export async function POST(req) {
  const { response } = await requireAuth(['admin'])
  if (response) return response
  const { data: body, error: validationError } = parseBody(enlaceAccesoSchema, await leerJson(req))
  if (validationError) return validationError

  const { data: alumna } = await supabaseAdmin
    .from('alumnos').select('id, nombre, email, telefono').eq('id', body.alumno_id).maybeSingle()
  if (!alumna) return Response.json({ error: 'No encontramos a esta alumna.' }, { status: 404 })
  if (!alumna.email) return Response.json({ error: 'Agrega primero su correo: con él entra a la app.' }, { status: 400 })

  const [fichas, cuentas] = await Promise.all([fichasPorEmail(alumna.email), cuentasPorEmail(alumna.email)])
  if (cuentas.some(c => c.rol !== 'alumno')) {
    return Response.json({ error: 'Ese correo es de alguien del equipo. Cámbialo en la ficha.' }, { status: 409 })
  }
  if (fichas.length > 1) {
    return Response.json({ error: 'Hay dos fichas con ese correo. Deja una sola para poder darle acceso.' }, { status: 409 })
  }

  const { token, ...enlace } = nuevoToken()
  const { error: e1 } = await supabaseAdmin
    .from('solicitudes_acceso').update({ token_hash: null, token_vence: null }).eq('alumno_id', alumna.id)
  const { error: e2 } = await supabaseAdmin.from('solicitudes_acceso').insert({
    nombre: alumna.nombre, email: alumna.email.trim().toLowerCase(), telefono: alumna.telefono,
    estado: 'aceptada', respondida_at: new Date().toISOString(), alumno_id: alumna.id, ...enlace,
  })
  if (e1 || e2) return Response.json({ error: 'No se pudo crear el enlace. Intenta de nuevo.' }, { status: 500 })
  return Response.json({ alumna: { id: alumna.id, nombre: alumna.nombre, telefono: alumna.telefono }, token })
}
