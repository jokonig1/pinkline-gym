'use client'
import { useCallback, useRef, useState } from 'react'
import Link from 'next/link'
import { Figtree } from 'next/font/google'
import { useTheme } from '@/app/providers'
import { Icono } from './ui'
import './panel.css'

const figtree = Figtree({ subsets: ['latin'] })

/** Aviso breve abajo de la pantalla, con la opción de deshacer. */
export function useAviso() {
  const [toast, setToast] = useState(null)
  const reloj = useRef(null)
  const avisar = useCallback((texto, deshacer) => {
    clearTimeout(reloj.current)
    setToast({ texto, deshacer, id: Date.now() })
    reloj.current = setTimeout(() => setToast(null), 6000)
  }, [])
  const cerrarToast = useCallback(() => setToast(null), [])
  return { avisar, toast, cerrarToast }
}

/** Página sin barra inferior, con el estilo de la app (pedir acceso, crear contraseña, primer ingreso). */
export function MarcoSuelto({ children }) {
  return <div className={`panel alumna suelta ${figtree.className}`}><main>{children}</main></div>
}

/** Navegación inferior (lateral en computador), contenido y avisos. */
export default function Marco({ secciones, actual, conAviso = {}, className = '', toast, cerrarToast, children }) {
  const { theme } = useTheme()
  return (
    <div className={`panel ${className} ${figtree.className}`}>
      <nav className="nav" aria-label="Secciones">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="logo" alt="Pinkline"
          src={theme === 'dark' ? '/imagenes pinkline/Pinkline-blanco-rosado.svg' : '/imagenes pinkline/Pinkline.svg'} />
        {secciones.map(s => (
          <Link key={s.href} href={s.href} aria-current={s === actual ? 'page' : undefined}>
            <i><Icono n={s.icono} /></i>{s.label}
            {conAviso[s.label] && <span className="pt"><span className="sr">con avisos</span></span>}
          </Link>
        ))}
      </nav>
      <main>{children}</main>
      <div role="status">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.texto}</span>
            <button type="button" onClick={() => { cerrarToast(); toast.deshacer?.() }}>
              {toast.deshacer ? 'Deshacer' : 'Listo'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
