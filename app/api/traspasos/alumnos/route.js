import { leerJson } from '@/lib/limites'
import { requireAuth } from '@/lib/auth'
import { alumnasAjenas, esDelEquipo, sinAcceso } from '@/lib/permisos'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { traspasarAlumnosSchema, parseBody } from '@/lib/schemas'

/**
 * POST /api/traspasos/alumnos — traspaso permanente de uno o varios alumnos
 * a otro coach. Usa supabaseAdmin (bypasea RLS) porque reasignar el coach de
 * un alumno a un coach DISTINTO del propio no siempre pasa las políticas de
 * fila pensadas para "cada coach gestiona lo suyo".
 */
export async function POST(req) {
  const { response, user, profile } = await requireAuth(['admin', 'coach'])
  if (response) return response

  const { data: body, error: validationError } = parseBody(traspasarAlumnosSchema, await leerJson(req))
  if (validationError) return validationError

  const { alumno_ids, coach_nuevo_id } = body
  if (profile.rol !== 'admin' && (await alumnasAjenas(user.id, alumno_ids)).length) return sinAcceso()
  if (!(await esDelEquipo(coach_nuevo_id))) {
    return Response.json({ error: 'Esa coach ya no está activa. Elige a otra.' }, { status: 400 })
  }

  const { error: errAlumnos } = await supabaseAdmin
    .from('alumnos')
    .update({ coach_id: coach_nuevo_id })
    .in('id', alumno_ids)

  if (errAlumnos) return Response.json({ error: 'Error al traspasar los alumnos' }, { status: 500 })

  const { error: errHorarios } = await supabaseAdmin
    .from('alumno_horarios')
    .update({ coach_id: coach_nuevo_id })
    .in('alumno_id', alumno_ids)
    .eq('activo', true)

  if (errHorarios) return Response.json({ error: 'Error al traspasar los horarios' }, { status: 500 })

  return Response.json({ ok: true, traspasados: alumno_ids.length })
}
