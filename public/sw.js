// Recibe los avisos aunque la app esté cerrada. No guarda páginas ni datos.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))

self.addEventListener('push', e => {
  let aviso = {}
  try { aviso = e.data.json() } catch {}
  // iPhone quita el permiso si llega un aviso y no se muestra nada: siempre se muestra algo.
  e.waitUntil(self.registration.showNotification(aviso.titulo || 'Pinkline', {
    body: aviso.texto || 'Tienes novedades en la app.',
    icon: '/iconos/icono-192.png',
    badge: '/iconos/aviso-96.png',
    lang: 'es-CL',
    tag: 'solicitudes', // uno nuevo reemplaza al anterior en vez de acumularse
    renotify: true,
    data: { url: aviso.url || '/' },
  }))
})

self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = new URL(e.notification.data?.url || '/', self.location.origin)
  if (url.origin !== self.location.origin) return
  e.waitUntil((async () => {
    const [abierta] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (abierta) {
      try {
        await abierta.focus()
        await abierta.navigate(url.href)
        return
      } catch {}
    }
    await self.clients.openWindow(url.href)
  })())
})
