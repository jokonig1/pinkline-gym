import './globals.css'
import { ThemeProvider } from './providers'

export const metadata = {
  metadataBase: new URL('https://pinklinegym.com'),
  title: 'Pinkline Gimnasio',
  description: 'Entrenamiento personalizado exclusivo para mujeres.',
  // Nombre bajo el ícono en el iPhone.
  appleWebApp: { title: 'Pinkline' },
  icons: {
    icon: '/imagenes pinkline/Pinkline-iso-rosado.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Pinkline Gimnasio',
    description: 'Entrenamiento personalizado exclusivo para mujeres.',
    images: ['/foto.wsp.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pinkline Gimnasio',
    description: 'Entrenamiento personalizado exclusivo para mujeres.',
    images: ['/foto.wsp.jpeg'],
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Previene el flash al cargar: aplica el tema guardado antes de que React hidrate */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){var t=localStorage.getItem('theme')||'light';document.documentElement.classList.toggle('dark',t==='dark');}())` }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
