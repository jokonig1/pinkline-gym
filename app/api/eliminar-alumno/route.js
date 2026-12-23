import { leerJson } from '@/lib/limites'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { requireAuth } from '@/lib/auth'
import { cuentasPorEmail, fichasPorEmail } from '@/lib/acceso'
import { eliminarAlumnoSchema, parseBody } from '@/lib/schemas'

export async function DELETE(request) {
  const { response } = await requireAuth(['admin'])
  if (response) return response

  const { data: body, error: validationError } = parseBody(eliminarAlumnoSchema, await leerJson(request))
  if (validationError) return validationError
  const { id } = body
  const { data: ficha, error: e0 } = await supabaseAdmin.from('alumnos').select('email').eq('id', id).maybeSingle()
  if (e0) return Response.json({ error: 'Error al buscar la ficha' }, { status: 500 })

  // Eliminar en orden para respetar foreign keys:
  // 1. Asistencias y rutinas anotadas: apuntan a los horarios sin borrado en
  //    cascada, así que con ellas presentes el paso 3 fallaba.
  for (const tabla of ['asistencias', 'sesiones_rutina']) {
    const { error } = await supabaseAdmin.from(tabla).delete().eq('alumno_id', id)
    if (error) return Response.json({ error: 'Error al eliminar su historial' }, { status: 500 })
  }

  // 2. Excepciones de horario
  const { error: e1 } = await supabaseAdmin
    .from('alumno_horarios_excepciones')
    .delete()
    .eq('alumno_id', id)

  if (e1) return Response.json({ error: 'Error al eliminar excepciones' }, { status: 500 })

  // 3. Horarios recurrentes
  const { error: e2 } = await supabaseAdmin
    .from('alumno_horarios')
    .delete()
    .eq('alumno_id', id)

  if (e2) return Response.json({ error: 'Error al eliminar horarios' }, { status: 500 })

  // 4. El alumno
  const { error: e3 } = await supabaseAdmin
    .from('alumnos')
    .delete()
    .eq('id', id)

  if (e3) return Response.json({ error: 'Error al eliminar el alumno' }, { status: 500 })

  // 5. Su cuenta, para que no quede guardado su correo ni pueda seguir entrando.
  //    Nunca la de alguien del equipo, ni si otra ficha usa el mismo correo.
  let cuentaBorrada = true
  if (ficha?.email) {
    try {
      const [otras, cuentas] = await Promise.all([fichasPorEmail(ficha.email), cuentasPorEmail(ficha.email)])
      if (!otras.length) {
        for (const c of cuentas.filter(x => x.rol === 'alumno')) {
          const { error } = await supabaseAdmin.auth.admin.deleteUser(c.id)
          if (error) throw error
        }
      }
    } catch (e) {
      console.error('No se pudo borrar la cuenta:', e.message)
      cuentaBorrada = false
    }
  }

  return Response.json({ ok: true, cuentaBorrada })
}
