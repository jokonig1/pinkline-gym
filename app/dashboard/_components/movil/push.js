import { api } from './util'

// Avisos en este celular. El que los recibe y los muestra es public/sw.js.

const RUTA = '/api/admin/avisos'

const suscripcion = async () => {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null
  return (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription() ?? null
}
const datosDe = s => { const { endpoint, keys } = s.toJSON(); return { endpoint, keys } }

/**
 * Deja todo listo para activar con un toque. Devuelve { estado, clave }, con estado
 * 'activo' | 'apagado' | 'bloqueado' | 'instalar' (iPhone sin la app en el inicio) |
 * 'sin-soporte' | 'no-disponible'.
 */
export async function prepararAvisos() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    // En iPhone los avisos existen solo dentro de la app agregada a la pantalla de inicio.
    const esIphone  = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
    const instalada = navigator.standalone || window.matchMedia('(display-mode: standalone)').matches
    return { estado: esIphone && !instalada ? 'instalar' : 'sin-soporte' }
  }
  try {
    const { clave } = await api(RUTA)
    await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
    if (Notification.permission === 'denied') return { estado: 'bloqueado', clave }
    const actual = Notification.permission === 'granted' ? await suscripcion() : null
    if (!actual) return { estado: 'apagado', clave }
    // Por si el servidor lo olvidó, o antes entró otra persona en este celular.
    await api(RUTA, 'POST', datosDe(actual))
    return { estado: 'activo', clave }
  } catch { return { estado: 'no-disponible' } }
}

/** Llamar directo desde el toque: iPhone no muestra la pregunta del permiso si antes hay una espera. */
export async function activarAvisos(clave) {
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') return permiso === 'denied' ? 'bloqueado' : 'apagado'
  const { pushManager } = await navigator.serviceWorker.ready
  const s = await pushManager.getSubscription() || await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: Uint8Array.from(atob(clave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
  })
  try { await api(RUTA, 'POST', { ...datosDe(s), probar: true }) }
  catch (e) { await s.unsubscribe().catch(() => {}); throw e }
  return 'activo'
}

export async function apagarAvisos() {
  const s = await suscripcion()
  if (!s) return
  const { endpoint } = s
  await s.unsubscribe()
  // Si esto falla no importa: el servidor lo olvida cuando el próximo aviso rebote.
  await api(RUTA, 'DELETE', { endpoint }).catch(() => {})
}

/** Al cerrar sesión, este celular deja de recibir avisos. No hace esperar más de 3 segundos. */
export const olvidarCelular = () => Promise.race([
  apagarAvisos().catch(() => {}),
  new Promise(listo => setTimeout(listo, 3000)),
])
