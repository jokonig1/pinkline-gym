import { createHash, randomBytes } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase/admin'

/**
 * Enlaces para crear (o cambiar) la contraseña. La administradora los manda por
 * WhatsApp. En la base solo queda el hash: quien la lea no puede usar el enlace.
 */
const DIAS_VIGENCIA = 7

export const hashToken = token => createHash('sha256').update(token).digest('hex')

export function nuevoToken() {
  const token = randomBytes(24).toString('base64url')
  return {
    token,
    token_hash:  hashToken(token),
    token_vence: new Date(Date.now() + DIAS_VIGENCIA * 24 * 3600 * 1000).toISOString(),
  }
}

// ilike trata "_" y "%" como comodines: quedarse solo con la coincidencia exacta.
async function porEmail(tabla, columnas, email) {
  const buscado = email.trim().toLowerCase()
  const { data, error } = await supabaseAdmin.from(tabla).select(columnas).ilike('email', buscado)
  if (error) throw new Error(error.message)
  return (data || []).filter(f => f.email?.trim().toLowerCase() === buscado)
}
export const fichasPorEmail  = email => porEmail('alumnos', 'id, nombre, email, activo', email)
export const cuentasPorEmail = email => porEmail('profiles', 'id, email, rol', email)
