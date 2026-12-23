import { requireAuth } from '@/lib/auth'
import { clavesAvisos, guardarCelular, mandarAviso } from '@/lib/avisos'
import { demasiados, leerJson } from '@/lib/limites'
import { celularAvisosSchema, parseBody, quitarCelularSchema } from '@/lib/schemas'
import { supabaseAdmin } from '@/lib/supabase/admin'

const noDisponible = () => Response.json({ error: 'Los avisos todavía no están disponibles.' }, { status: 503 })

/** GET /api/admin/avisos — la clave pública que el celular necesita para activar los avisos. */
export async function GET() {
  const { response } = await requireAuth(['admin'])
  if (response) return response
  const claves = await clavesAvisos()
  return claves ? Response.json({ clave: claves.publica }) : noDisponible()
}

/** POST /api/admin/avisos — guarda este celular. Con `probar`, le manda un aviso de prueba. */
export async function POST(req) {
  const { response, user } = await requireAuth(['admin'])
  if (response) return response
  const { data: body, error: validationError } = parseBody(celularAvisosSchema, await leerJson(req))
  if (validationError) return validationError
  if (await demasiados('avisos', user.id, 60, 3600)) {
    return Response.json({ error: 'Son muchos intentos. Prueba más tarde.' }, { status: 429 })
  }
  if (!await guardarCelular(user.id, body)) return noDisponible()
  if (!body.probar) return Response.json({ ok: true })

  const llegaron = await mandarAviso([{ endpoint: body.endpoint, ...body.keys }], {
    titulo: 'Avisos activados', texto: 'Te avisaremos aquí cuando alguien pida acceso.', url: '/dashboard/admin/solicitudes',
  })
  return llegaron ? Response.json({ ok: true })
    : Response.json({ error: 'No pudimos mandar el aviso de prueba. Intenta de nuevo.' }, { status: 502 })
}

/** DELETE /api/admin/avisos — deja de avisar en este celular. */
export async function DELETE(req) {
  const { response, user } = await requireAuth(['admin'])
  if (response) return response
  const { data: body, error: validationError } = parseBody(quitarCelularSchema, await leerJson(req))
  if (validationError) return validationError
  const { error } = await supabaseAdmin.from('avisos_celulares').delete().eq('endpoint', body.endpoint).eq('user_id', user.id)
  return error ? noDisponible() : Response.json({ ok: true })
}
