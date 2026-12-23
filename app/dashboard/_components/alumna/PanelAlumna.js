'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import CerrarSesion from '../movil/CerrarSesion'
import Marco, { MarcoSuelto, useAviso } from '../movil/Marco'
import { Boton, Cabecera, Cargando } from '../movil/ui'
import { api } from '../movil/util'
import PrimerIngreso from './PrimerIngreso'
import Tutorial from './Tutorial'

const B = '/dashboard/alumno'
const SECCIONES = [
  { label: 'Hoy',      icono: 'home',  href: B },
  { label: 'Rutina',   icono: 'pesa',  href: `${B}/rutina` },
  { label: 'Comida',   icono: 'food',  href: `${B}/comida` },
  { label: 'Progreso', icono: 'chart', href: `${B}/progreso` },
  { label: 'Clases',   icono: 'cal',   href: `${B}/clases` },
]

const Ctx = createContext(null)
/**
 * { alumna, setAlumna, horarios, excepciones, asistencias, sesiones, anotarSesion(sesion), avisar(texto, deshacer?) }
 * Clases y rutinas se cargan una vez y las comparten todas las secciones.
 */
export const useAlumna = () => useContext(Ctx)

export default function PanelAlumna({ children }) {
  const pathname = usePathname()
  const { avisar, toast, cerrarToast } = useAviso()
  const [alumna,   setAlumna]   = useState(undefined)
  const [datos,    setDatos]    = useState(null)
  const [error,    setError]    = useState('')
  const [tutorial, setTutorial] = useState(false)

  const cargar = useCallback(async () => {
    setError('')
    try {
      const a = await api('/api/alumno/perfil')
      if (a) {
        const [h, asistencias, sesiones] = await Promise.all([
          api(`/api/alumno/horarios?alumno_id=${a.id}`),
          api(`/api/asistencias?alumno_id=${a.id}`),
          api(`/api/sesiones-rutina?alumno_id=${a.id}&limit=200`),
        ])
        setDatos({ ...h, asistencias, sesiones })
      }
      setAlumna(a)
    } catch (e) { setError(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const anotarSesion = useCallback(s => setDatos(d => ({
    ...d, sesiones: [s, ...d.sesiones.filter(x => x.id !== s.id)].sort((a, b) => b.fecha.localeCompare(a.fecha)),
  })), [])

  const valor = useMemo(() => ({ alumna, setAlumna, ...datos, anotarSesion, avisar }), [alumna, datos, anotarSesion, avisar])

  if (alumna === undefined || alumna === null) return (
    <MarcoSuelto>
      <Cabecera titulo={<b>Pinkline</b>} accion={<CerrarSesion className="r" />} />
      <div className="cuerpo p" style={{ paddingTop: 24 }}>
        {error ? <><p className="err" role="alert">{error}</p><Boton ancho onClick={cargar}>Intentar de nuevo</Boton></>
          : alumna === undefined ? <Cargando />
          : <p style={{ fontSize: 18 }}>Tu cuenta no tiene una ficha de alumna. Escríbele a la administración del gimnasio para que la revise.</p>}
      </div>
    </MarcoSuelto>
  )

  // Primer ingreso: primero sus datos y después el tutorial.
  if (!alumna.datos_completados_at) return (
    <MarcoSuelto><PrimerIngreso alumna={alumna} onListo={d => { setTutorial(true); setAlumna(a => ({ ...a, ...d })) }} /></MarcoSuelto>
  )
  if (tutorial) return <MarcoSuelto><Tutorial onListo={() => setTutorial(false)} /></MarcoSuelto>

  const actual = SECCIONES.slice(1).find(s => pathname.startsWith(s.href)) || (pathname === B ? SECCIONES[0] : null)
  return (
    <Ctx.Provider value={valor}>
      <Marco className="alumna" secciones={SECCIONES} actual={actual} toast={toast} cerrarToast={cerrarToast}>{children}</Marco>
    </Ctx.Provider>
  )
}
