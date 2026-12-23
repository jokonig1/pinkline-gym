'use client'
import { useEffect, useState } from 'react'
import { activarAvisos, apagarAvisos, prepararAvisos } from './push'
import { usePanel } from './PanelMovil'
import { Boton, Fila } from './ui'

const AYUDA = {
  'instalar':    'En iPhone, primero agrega Pinkline a la pantalla de inicio: en Safari, Compartir y luego Agregar a inicio. Después abre la app desde ese ícono y actívalos aquí.',
  'bloqueado':   'Este celular tiene bloqueados los avisos de Pinkline. Permítelos en los ajustes de notificaciones del celular y vuelve a abrir la app.',
  'sin-soporte': 'Este navegador no puede recibir avisos. En Android usa Chrome; en iPhone necesitas iOS 16.4 o más nuevo.',
}

/** Activa los avisos de solicitudes en este celular. `como`: 'caja' (desaparece al activarlos) o 'fila' (interruptor). */
export default function AvisosCelular({ como }) {
  const { avisar } = usePanel()
  const [{ estado, clave }, setAvisos] = useState({ estado: null })
  const [ocupado, setOcupado] = useState(false)
  const [error,   setError]   = useState('')

  useEffect(() => {
    let vigente = true
    prepararAvisos().then(a => { if (vigente) setAvisos(a) })
    return () => { vigente = false }
  }, [])

  const activo = estado === 'activo'
  async function cambiar() {
    setOcupado(true); setError('')
    try {
      const nuevo = activo ? (await apagarAvisos(), 'apagado') : await activarAvisos(clave)
      setAvisos({ estado: nuevo, clave })
      if (nuevo === 'activo') avisar('Avisos activados. Te mandamos uno de prueba.')
      else if (activo) avisar('Avisos desactivados en este celular.')
    } catch (e) {
      setError(e.name === 'Error' ? e.message : 'No pudimos activar los avisos. Revisa tu internet e intenta de nuevo.')
    }
    setOcupado(false)
  }

  if (!estado || estado === 'no-disponible') return null
  const ayuda = AYUDA[estado]
  const fallo = error && <p className="err" role="alert">{error}</p>

  if (como === 'fila') return (
    <>
      <Fila icono="bell" titulo="Avisos de solicitudes" detalle="En este celular" role="switch" aria-checked={activo}
        disabled={ocupado || !!ayuda} onClick={cambiar} fin={<span className="g">{activo ? 'Activado' : 'Desactivado'}</span>} />
      {ayuda && <p className="g">{ayuda}</p>}
      {fallo}
    </>
  )
  if (activo) return null
  return (
    <div className="caja" style={{ marginTop: 16 }}>
      <b style={{ fontSize: 17 }}>Entérate al momento</b>
      <p style={{ margin: ayuda ? '4px 0 0' : '4px 0 14px' }}>{ayuda || 'Recibe un aviso en este celular cuando alguien pida acceso.'}</p>
      {!ayuda && <Boton ancho disabled={ocupado} onClick={cambiar}>{ocupado ? 'Activando…' : 'Activar avisos'}</Boton>}
      {fallo}
    </div>
  )
}
