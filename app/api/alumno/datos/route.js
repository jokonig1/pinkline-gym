import { leerJson } from '@/lib/limites'
import { edad } from '@/app/dashboard/_components/movil/util'
import { requireAuth } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { alumnaDeSesion, sinAcceso } from '@/lib/permisos'
import { datosAlumnaSchema, parseBody } from '@/lib/schemas'

/**
 * POST /api/alumno/datos — la alumna completa (o corrige) sus propios datos:
 * nacimiento, altura, peso, salud y objetivo.
 */
export async function POST(req) {
  const { response, user } = await requireAuth(['alumno'])
  if (response) return response
  const { data: body, error: validationError } = parseBody(datosAlumnaSchema, await leerJson(req))
  if (validationError) return validationError

  const propia = await alumnaDeSesion(user)
  if (!propia) return sinAcceso()

  const anios = edad(body.fecha_nacimiento)
  if (anios < 10 || anios > 100) return Response.json({ error: 'Revisa tu fecha de nacimiento.' }, { status: 400 })
  if (anios < 18 && !body.apoderado) {
    return Response.json({ error: 'Falta la autorización de tu mamá, papá o representante legal.' }, { status: 400 })
  }

  if (body.peso_kg) {
    const { error } = await supabaseAdmin.from('peso_alumno').upsert(
      { alumno_id: propia.id, fecha: body.fecha || new Date().toISOString().slice(0, 10), peso_kg: body.peso_kg },
      { onConflict: 'alumno_id,fecha' }
    )
    if (error) return Response.json({ error: 'No pudimos guardar tu peso. Intenta de nuevo.' }, { status: 500 })
  }

  const ahora = new Date().toISOString()
  const { data, error } = await supabaseAdmin
    .from('alumnos')
    .update({
      fecha_nacimiento: body.fecha_nacimiento, altura_cm: body.altura_cm, objetivos: body.objetivos,
      restricciones_medicas: body.restricciones_medicas || null,
      consentimiento_salud_at: ahora, datos_completados_at: ahora,
      ...(anios < 18 && { apoderado_nombre: body.apoderado.nombre, apoderado_telefono: body.apoderado.telefono, apoderado_autoriza_at: ahora }),
    })
    .eq('id', propia.id)
    .select('fecha_nacimiento, altura_cm, objetivos, restricciones_medicas, datos_completados_at')
    .single()
  if (error) return Response.json({ error: 'No pudimos guardar tus datos. Intenta de nuevo.' }, { status: 500 })
  return Response.json(data)
}
