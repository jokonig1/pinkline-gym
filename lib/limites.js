import { createHmac } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase/admin'

/** Tamaño máximo de un pedido. El más grande que hace la app (una rutina completa) pesa mucho menos. */
const MAX_BYTES = 200_000

/**
 * Lee el JSON de un pedido sin cargar más de MAX_BYTES en memoria.
 * Devuelve null si viene vacío, mal escrito o demasiado grande: parseBody lo rechaza con un 400.
 */
export async function leerJson(req) {
  if (!req.body || Number(req.headers.get('content-length')) > MAX_BYTES) return null
  const partes = []
  let total = 0
  try {
    for await (const parte of req.body) {
      total += parte.byteLength
      if (total > MAX_BYTES) return null
      partes.push(parte)
    }
    return JSON.parse(Buffer.concat(partes).toString('utf8'))
  } catch { return null }
}

/** Vercel escribe estas cabeceras, así que quien visita no puede inventarlas. */
export const ipDe = req =>
  req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'sin-ip'

const memoria = new Map()

function pasadoEnMemoria(clave, maximo, segundos) {
  const ahora = Date.now()
  if (memoria.size > 5000) memoria.clear()
  const x = memoria.get(clave)
  if (!x || x.hasta < ahora) { memoria.set(clave, { n: 1, hasta: ahora + segundos * 1000 }); return false }
  return ++x.n > maximo
}

/**
 * true si `quien` ya hizo más de `maximo` intentos de `accion` en los últimos `segundos`.
 * Cuenta en la memoria del servidor y también en la base (función contar_intento),
 * porque en Vercel puede haber varios servidores a la vez. Si la base no responde o
 * todavía no tiene esa función, sigue valiendo el conteo en memoria.
 * La IP se guarda cifrada (HMAC), nunca tal cual.
 */
export async function demasiados(accion, quien, maximo, segundos) {
  const clave = `${accion}:${createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY || '').update(quien).digest('hex').slice(0, 32)}`
  if (pasadoEnMemoria(clave, maximo, segundos)) return true
  const { data, error } = await supabaseAdmin.rpc('contar_intento', { p_clave: clave, p_segundos: segundos })
  return !error && data > maximo
}
