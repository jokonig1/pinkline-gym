import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { cuentasPorEmail, fichasPorEmail, nuevoToken } from '@/lib/acceso'
import { avisarAceptada } from '@/lib/correo'
import { responderSolicitudSchema, parseBody } from '@/lib/schemas'

const COLUMNAS = 'id, nombre, email, telefono, estado, alumno_id, created_at, respondida_at'

/** GET /api/admin/solicitudes — pendientes primero (de la más antigua a la más nueva) y las últimas respondidas. */
export async function GET() {
  const { response } = await requireAuth(['admin'])
  if (response) return response

  const tabla = () => supabaseAdmin.from('solicitudes_acceso').select(COLUMNAS)
  const [pendientes, respondidas] = await Promise.all([
    tabla().eq('estado', 'pendiente').order('created_at'),
    tabla().neq('estado', 'pendiente').order('respondida_at', { ascending: false }).limit(30),
  ])
  if (pendientes.error || respondidas.error) {
    return Response.json({ error: 'No pudimos cargar las solicitudes.' }, { status: 500 })
  }
  return Response.json({ pendientes: pendientes.data, respondidas: respondidas.data })
}

/**
 * POST /api/admin/solicitudes — aceptar o rechazar.
 * Al aceptar se crean la ficha y la cuenta, con la contraseña que la alumna eligió al
 * pedir acceso, y se le avisa por correo. Si no se puede (la solicitud no trae contraseña,
 * o el correo ya tenía cuenta), se responde con un enlace para que la cree (ver /api/bienvenida).
 */
export async function POST(req) {
  const { response } = await requireAuth(['admin'])
  if (response) return response
  const { data: body, error: validationError } = parseBody(responderSolicitudSchema, await leerJson(req))
  if (validationError) return validationError

  const responder = (cambios, desde = 'pendiente') => supabaseAdmin
    .from('solicitudes_acceso')
    .update({ respondida_at: new Date().toISOString(), ...cambios })
    .eq('id', body.id).eq('estado', desde)
    .select(COLUMNAS).maybeSingle()
  const yaRespondida = () => Response.json({ error: 'Esta solicitud ya fue respondida.' }, { status: 409 })

  if (!body.aceptar) {
    const { data, error } = await responder({ estado: 'rechazada', clave_hash: null })
    if (error) return Response.json({ error: 'No se pudo rechazar la solicitud.' }, { status: 500 })
    return data ? Response.json(data) : yaRespondida()
  }

  const { data: solicitud } = await supabaseAdmin
    .from('solicitudes_acceso').select(`${COLUMNAS}, clave_hash`).eq('id', body.id).maybeSingle()
  if (!solicitud) return Response.json({ error: 'No encontramos la solicitud.' }, { status: 404 })
  if (solicitud.estado !== 'pendiente') return yaRespondida()

  // Sin esto, alguien podría pedir acceso con el correo de otra persona (o del
  // equipo) y recibir un enlace para cambiarle la contraseña.
  const [fichas, cuentas] = await Promise.all([fichasPorEmail(solicitud.email), cuentasPorEmail(solicitud.email)])
  if (cuentas.some(c => c.rol !== 'alumno')) {
    return Response.json({ error: 'Ese correo es de alguien del equipo. No se puede usar para una alumna.' }, { status: 409 })
  }
  // Una cuenta sin ficha es de una alumna que ya se eliminó: puede volver a entrar.
  if (fichas.length) {
    return Response.json({ error: `Ya existe la ficha de ${fichas[0].nombre} con ese correo. Si es ella, mándale un enlace nuevo desde su ficha.` }, { status: 409 })
  }

  // Primero se toma la solicitud: si se toca Aceptar dos veces, solo una sigue.
  const { data: tomada, error: e1 } = await responder({ estado: 'aceptada' })
  if (e1) return Response.json({ error: 'No se pudo aceptar la solicitud.' }, { status: 500 })
  if (!tomada) return yaRespondida()

  const { data: alumna, error: e2 } = await supabaseAdmin
    .from('alumnos')
    .insert({
      nombre: solicitud.nombre, email: solicitud.email, telefono: solicitud.telefono,
      tipo_clase: body.tipo_clase || 'Semi Personalizado', plan: body.plan || '3x/sem', coach_id: body.coach_id || null,
    })
    .select('id, nombre, telefono').single()
  if (e2) {
    await responder({ estado: 'pendiente', respondida_at: null }, 'aceptada')
    return Response.json({ error: 'No se pudo crear la ficha. Intenta de nuevo.' }, { status: 500 })
  }

  if (solicitud.clave_hash && !cuentas.length) {
    const { error: e3 } = await supabaseAdmin.auth.admin.createUser({
      email: solicitud.email, password_hash: solicitud.clave_hash, email_confirm: true,
      user_metadata: { nombre: solicitud.nombre },
    })
    if (!e3) {
      await responder({ alumno_id: alumna.id, clave_hash: null }, 'aceptada')
      return Response.json({ alumna, correo: await avisarAceptada(solicitud) })
    }
    console.error('No se pudo crear la cuenta al aceptar:', e3.code || e3.message)
  }
  const { token, ...enlace } = nuevoToken()
  const { error: e4 } = await responder({ alumno_id: alumna.id, clave_hash: null, ...enlace }, 'aceptada')
  if (e4) return Response.json({ error: 'La ficha quedó creada, pero falta su acceso. Mándale un enlace desde su ficha.' }, { status: 500 })
  return Response.json({ alumna, token })
}

/** PATCH /api/admin/solicitudes — deshacer un rechazo. */
export async function PATCH(req) {
  const { response } = await requireAuth(['admin'])
  if (response) return response
  const { data: body, error: validationError } = parseBody(responderSolicitudSchema.pick({ id: true }), await leerJson(req))
  if (validationError) return validationError
  const { data } = await supabaseAdmin
    .from('solicitudes_acceso').update({ estado: 'pendiente', respondida_at: null })
    .eq('id', body.id).eq('estado', 'rechazada').select(COLUMNAS).maybeSingle()
  return data ? Response.json(data) : Response.json({ error: 'No se pudo deshacer.' }, { status: 409 })
}
