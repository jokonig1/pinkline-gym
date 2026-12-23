import { hash } from 'bcryptjs'
import { after } from 'next/server'
import { avisarSolicitud } from '@/lib/avisos'
import { demasiados, ipDe, leerJson } from '@/lib/limites'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { solicitudAccesoSchema, parseBody } from '@/lib/schemas'

const MAX_PENDIENTES = 300
const MAX_POR_HORA   = 100

/**
 * POST /api/solicitar-acceso — pública: alguien pide entrar a la app.
 * No crea ninguna cuenta: la contraseña queda cifrada en la solicitud y la cuenta
 * nace cuando la administración acepta (ver /api/admin/solicitudes). La respuesta es siempre la misma, para no revelar
 * si un correo ya está registrado.
 */
export async function POST(req) {
  // Amplio a propósito: en el gimnasio muchas alumnas comparten el mismo wifi.
  if (await demasiados('acceso', ipDe(req), 30, 3600)) {
    return Response.json({ error: 'Hay muchas solicitudes desde tu conexión. Intenta más tarde.' }, { status: 429 })
  }

  const datos = await leerJson(req)
  // Campo oculto en la página: solo lo llenan los programas automáticos.
  if (datos?.sitio) return Response.json({ ok: true })

  const { data, error: validationError } = parseBody(solicitudAccesoSchema, datos)
  if (validationError) return validationError
  const { password, ...body } = data
  // Antes de mirar la base, para que la demora no revele si el correo ya había pedido acceso.
  const clave_hash = await hash(password, 10)

  const { data: pendientes, error } = await supabaseAdmin
    .from('solicitudes_acceso')
    .select('email, telefono, created_at')
    .eq('estado', 'pendiente')
    .limit(MAX_PENDIENTES)
  if (error) return Response.json({ error: 'No pudimos enviar tu solicitud. Intenta más tarde.' }, { status: 500 })

  const haceUnaHora = Date.now() - 3600 * 1000
  if (pendientes.length >= MAX_PENDIENTES || pendientes.filter(p => new Date(p.created_at) > haceUnaHora).length >= MAX_POR_HORA) {
    return Response.json({ error: 'Hay muchas solicitudes en este momento. Intenta más tarde.' }, { status: 429 })
  }

  // La misma solicitud dos veces no se duplica y vale la primera contraseña: si no,
  // cualquiera que sepa el correo y el teléfono de otra persona podría cambiársela. Con otro teléfono sí queda aparte,
  // para que nadie pueda cambiar el número de la solicitud de otra persona.
  const digitos = t => (t || '').replace(/\D/g, '').slice(-8)
  if (pendientes.some(p => p.email === body.email && digitos(p.telefono) === digitos(body.telefono))) {
    return Response.json({ ok: true })
  }

  const { error: e2 } = await supabaseAdmin.from('solicitudes_acceso').insert({ ...body, clave_hash })
  if (e2) return Response.json({ error: 'No pudimos enviar tu solicitud. Intenta más tarde.' }, { status: 500 })
  // Después de responder: si el aviso falla, la solicitud igual quedó guardada.
  after(() => avisarSolicitud(body.nombre, pendientes.length + 1).catch(e => console.error('Aviso de solicitud:', e.message)))
  return Response.json({ ok: true })
}
