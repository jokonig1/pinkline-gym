'use client'
import { useState } from 'react'
import { Boton, Icono } from './ui'
import { enlaceWhatsapp, primerNombre } from './util'

/** Mensaje listo para mandarle a la alumna su enlace para crear la contraseña. */
export default function EnviarAcceso({ alumna, token }) {
  const [copiado, setCopiado] = useState(false)
  // El token va después de # para que no quede en los registros del servidor.
  const texto = `Hola, ${primerNombre(alumna.nombre)}. Ya tienes acceso a la app de Pinkline. Crea tu contraseña aquí: ${window.location.origin}/bienvenida#${token}`
  async function copiar() {
    try { await navigator.clipboard.writeText(texto); setCopiado(true) } catch { setCopiado(false) }
  }
  return (
    <>
      <p style={{ marginBottom: 12 }}>Mándale este mensaje a {primerNombre(alumna.nombre)}. El enlace es personal, sirve una vez y vence en 7 días.</p>
      <p className="caja" style={{ overflowWrap: 'anywhere', marginBottom: 14, userSelect: 'text' }}>{texto}</p>
      <div style={{ display: 'grid', gap: 10 }}>
        {alumna.telefono && <a className="btn pri w" href={enlaceWhatsapp(alumna.telefono, texto)} target="_blank" rel="noreferrer">Enviar por WhatsApp</a>}
        <Boton tipo="sec_" ancho onClick={copiar}><Icono n={copiado ? 'check' : 'copy'} s={20} />{copiado ? 'Mensaje copiado' : 'Copiar mensaje'}</Boton>
      </div>
    </>
  )
}
