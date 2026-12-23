import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { claseQueManeja, sinAcceso } from '@/lib/permisos'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { excepcionSchema, deshacerExcepcionSchema, parseBody } from '@/lib/schemas'

export async function POST(request) {
  const { response, user, profile } = await requireAuth(['admin', 'coach'])
  if (response) return response

  const { data: body, error: validationError } = parseBody(excepcionSchema, await leerJson(request))
  if (validationError) return validationError

  const { alumno_horario_id, fecha_original, fecha_nueva, hora_nueva, motivo, cancelado } = body

  const { data: existente } = await supabaseAdmin
    .from('alumno_horarios_excepciones')
    .select('id, fecha_nueva')
    .eq('alumno_horario_id', alumno_horario_id)
    .eq('fecha_original', fecha_original)
    .maybeSingle()

  // La fecha nueva que ya tenía la clase cuenta; la que se está pidiendo ahora, no.
  const clase = await claseQueManeja(user, profile, alumno_horario_id, [fecha_original, existente?.fecha_nueva])
  if (!clase) return sinAcceso()

  const payload = {
    alumno_horario_id,
    alumno_id:   clase.alumno_id || null,
    fecha_original,
    fecha_nueva: fecha_nueva || null,
    hora_nueva:  hora_nueva  || null,
    cancelado:   cancelado   || false,
    motivo:      motivo      || '',
  }

  let error
  if (existente) {
    ;({ error } = await supabaseAdmin
      .from('alumno_horarios_excepciones')
      .update(payload)
      .eq('id', existente.id))
  } else {
    ;({ error } = await supabaseAdmin
      .from('alumno_horarios_excepciones')
      .insert([payload]))
  }

  if (error) return Response.json({ error: 'Error al guardar la excepción' }, { status: 500 })
  return Response.json({ ok: true })
}

export async function DELETE(request) {
  const { response, user, profile } = await requireAuth(['admin', 'coach'])
  if (response) return response

  const { data: body, error: validationError } = parseBody(deshacerExcepcionSchema, await leerJson(request))
  if (validationError) return validationError

  const { data: exc } = await supabaseAdmin
    .from('alumno_horarios_excepciones')
    .select('alumno_horario_id, fecha_original, fecha_nueva')
    .eq('id', body.id)
    .maybeSingle()
  if (!exc) return Response.json({ ok: true }) // ya se había deshecho
  if (!(await claseQueManeja(user, profile, exc.alumno_horario_id, [exc.fecha_original, exc.fecha_nueva]))) return sinAcceso()

  const { error } = await supabaseAdmin
    .from('alumno_horarios_excepciones')
    .delete()
    .eq('id', body.id)

  if (error) return Response.json({ error: 'Error al restaurar el horario' }, { status: 500 })
  return Response.json({ ok: true })
}
