import type { MetadataRoute } from 'next'

/** Lo que usa el celular al agregar Pinkline a la pantalla de inicio. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Pinkline',
    short_name: 'Pinkline',
    description: 'Entrenamiento personalizado exclusivo para mujeres.',
    lang: 'es-CL',
    // Abre siempre acá, sin importar desde qué pantalla se agregó: con sesión, proxy.js lleva al panel.
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#f77cc8',
    icons: [
      { src: '/iconos/icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/iconos/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      // Android recorta este en círculo u otra forma: el logo va más chico para que no se corte.
      { src: '/iconos/icono-adaptable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
