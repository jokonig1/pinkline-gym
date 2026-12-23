import { requireAuth } from '@/lib/auth'
import { alumnaDeSesion } from '@/lib/permisos'

/**
 * GET /api/alumno/perfil
 * Devuelve la ficha de la alumna dueña de la sesión. El email sale de la sesión:
 * si viene uno en la URL se ignora, para que nadie pueda pedir la ficha de otra.
 */
export async function GET() {
  const { response, user } = await requireAuth()
  if (response) return response

  const alumna = await alumnaDeSesion(
    user,
    'id, nombre, rut, email, telefono, plan, tipo_clase, activo, created_at, vencimiento_plan, altura_cm, fecha_nacimiento, objetivos, restricciones_medicas, datos_completados_at, coach_id, coach:coach_id(id, nombre)'
  )
  return Response.json(alumna)
}
