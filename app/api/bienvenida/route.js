import { demasiados, ipDe, leerJson } from '@/lib/limites'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { cuentasPorEmail, hashToken } from '@/lib/acceso'
import { crearClaveSchema, parseBody } from '@/lib/schemas'

const vencido = () => Response.json({ error: 'Este enlace ya se usó o venció. Pídele uno nuevo a la administración.' }, { status: 410 })

const frenar  = req => demasiados('enlace', ipDe(req), 60, 900)
const esperar = () => Response.json({ error: 'Demasiados intentos. Espera unos minutos y abre el enlace de nuevo.' }, { status: 429 })

/** GET /api/bienvenida — con el token en la cabecera, dice a quién pertenece el enlace. */
export async function GET(req) {
  if (await frenar(req)) return esperar()
  const token = (req.headers.get('x-enlace') || '').slice(0, 100)
  const { data } = await supabaseAdmin
    .from('solicitudes_acceso').select('token_vence, alumno:alumno_id(nombre, email)')
    .eq('token_hash', hashToken(token)).maybeSingle()
  if (!data?.alumno || new Date(data.token_vence) < new Date()) return vencido()
  return Response.json({ nombre: data.alumno.nombre, email: data.alumno.email })
}

/** POST /api/bienvenida — crea la cuenta de la alumna, o le cambia la contraseña si ya tenía. */
export async function POST(req) {
  if (await frenar(req)) return esperar()
  const { data: body, error: validationError } = parseBody(crearClaveSchema, await leerJson(req))
  if (validationError) return validationError

  // Gastar el enlace antes de usarlo: dos envíos a la vez no pueden pasar los dos.
  const token_hash = hashToken(body.token)
  const { data: fila } = await supabaseAdmin
    .from('solicitudes_acceso').update({ token_hash: null })
    .eq('token_hash', token_hash).gt('token_vence', new Date().toISOString())
    .select('id, alumno:alumno_id(nombre, email)').maybeSingle()
  if (!fila?.alumno?.email) return vencido()

  const { nombre } = fila.alumno
  const email = fila.alumno.email.trim().toLowerCase()
  try {
    const cuentas = await cuentasPorEmail(email)
    if (cuentas.some(c => c.rol !== 'alumno')) return vencido()
    const { error } = cuentas.length
      ? await supabaseAdmin.auth.admin.updateUserById(cuentas[0].id, { password: body.password })
      : await supabaseAdmin.auth.admin.createUser({
          email, password: body.password, email_confirm: true, user_metadata: { nombre },
        })
    if (error) throw error
  } catch (e) {
    console.error('Error al crear la contraseña:', e.message)
    await supabaseAdmin.from('solicitudes_acceso').update({ token_hash }).eq('id', fila.id)
    const debil = e.code === 'weak_password'
    return Response.json({ error: debil ? 'Esa contraseña es muy fácil de adivinar. Prueba con otra.' : 'No pudimos crear tu contraseña. Intenta de nuevo.' }, { status: debil ? 400 : 500 })
  }
  return Response.json({ email })
}
