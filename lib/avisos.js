import { generateVAPIDKeys, sendNotification } from 'web-push'
import { demasiados } from '@/lib/limites'
import { supabaseAdmin } from '@/lib/supabase/admin'

/** Avisos en el celular (Web Push). Las tablas están en 20261227_avisos_y_clave.sql. */

const MAX_CELULARES = 10

/** { publica, privada }, o null si todavía no se corre el SQL. Se crean solas la primera vez. */
export async function clavesAvisos() {
  const leer = () => supabaseAdmin.from('avisos_claves').select('publica, privada').eq('id', 1).maybeSingle()
  const { data, error } = await leer()
  if (error) return null
  if (data) return data
  const { publicKey, privateKey } = generateVAPIDKeys()
  // Si otro servidor las creó al mismo tiempo, esta no se guarda y valen las de él.
  await supabaseAdmin.from('avisos_claves').insert({ id: 1, publica: publicKey, privada: privateKey })
  return (await leer()).data
}

/** Guarda el celular a nombre de esta persona. Devuelve false si no se pudo. */
export async function guardarCelular(userId, { endpoint, keys }) {
  const { error } = await supabaseAdmin.from('avisos_celulares').upsert(
    { endpoint, user_id: userId, p256dh: keys.p256dh, auth: keys.auth, visto_at: new Date().toISOString() },
    { onConflict: 'endpoint' })
  if (error) return false
  const { data } = await supabaseAdmin
    .from('avisos_celulares').select('endpoint').eq('user_id', userId).order('visto_at', { ascending: false })
  const sobran = (data || []).slice(MAX_CELULARES)
  for (const c of sobran) await supabaseAdmin.from('avisos_celulares').delete().eq('endpoint', c.endpoint)
  return true
}

/** Manda el aviso a cada celular y olvida los que ya no existen. Devuelve cuántos lo recibieron. */
export async function mandarAviso(celulares, aviso) {
  const claves = celulares.length ? await clavesAvisos() : null
  if (!claves) return 0
  const resultados = await Promise.all(celulares.map(async c => {
    try {
      await sendNotification({ endpoint: c.endpoint, keys: { p256dh: c.p256dh, auth: c.auth } }, JSON.stringify(aviso), {
        vapidDetails: { subject: 'https://pinklinegym.com', publicKey: claves.publica, privateKey: claves.privada },
        TTL: 24 * 3600, urgency: 'high', timeout: 8000,
      })
      return true
    } catch (e) {
      // 404 y 410: la persona desinstaló la app o quitó el permiso.
      if ([404, 410].includes(e.statusCode)) await supabaseAdmin.from('avisos_celulares').delete().eq('endpoint', c.endpoint)
      else console.error('No se pudo mandar el aviso:', e.statusCode || e.code || e.name)
      return false
    }
  }))
  return resultados.filter(Boolean).length
}

/**
 * Avisa a la administración que alguien pidió acceso. El nombre lo escribe cualquiera
 * en una página pública y se lee con el celular bloqueado: va solo el primero, y solo
 * si son letras, para que nadie pueda mandar mensajes ni enlaces por esta vía.
 */
export async function avisarSolicitud(nombre, pendientes) {
  if (await demasiados('aviso-solicitud', 'todas', 20, 3600)) return
  const { data: admins } = await supabaseAdmin.from('profiles').select('id, activo').eq('rol', 'admin')
  const ids = (admins || []).filter(a => a.activo !== false).map(a => a.id)
  if (!ids.length) return
  const { data: celulares } = await supabaseAdmin.from('avisos_celulares').select('endpoint, p256dh, auth').in('user_id', ids)
  const primero = nombre.trim().split(/\s+/)[0]
  const quien   = /^[\p{L}\p{M}'’-]{2,20}$/u.test(primero) ? primero : 'Alguien'
  await mandarAviso(celulares || [], {
    titulo: 'Nueva solicitud de acceso',
    texto:  `${quien} pide entrar a la app.${pendientes > 1 ? ` Tienes ${pendientes} solicitudes por revisar.` : ''}`,
    url:    '/dashboard/admin/solicitudes',
  })
}
