'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Marco, { useAviso } from './Marco'

const secciones = (base, cuarta) => [
  { label: 'Inicio',   icono: 'home',  href: base },
  { label: 'Alumnas',  icono: 'users', href: `${base}/alumnos` },
  { label: 'Horarios', icono: 'cal',   href: `${base}/horarios` },
  cuarta,
  { label: 'Más',      icono: 'grid',  href: `${base}/mas` },
]
const ADMIN = secciones('/dashboard/admin', { label: 'Pagos', icono: 'pay', href: '/dashboard/admin/contabilidad' })
const COACH = secciones('/dashboard/coach', { label: 'Rutinas', icono: 'pesa', href: '/dashboard/coach/rutinas' })

const Ctx = createContext(null)
/** Panel del equipo. `base` es la ruta del panel y `esCoach` limita todo a lo propio.
 * { perfil, setPerfil, base, esCoach, sinHorario, sinPago, solicitudes, refrescarAvisos, avisar(texto, deshacer?) } */
export const usePanel = () => useContext(Ctx)

export default function PanelMovil({ perfil: inicial, children }) {
  const pathname = usePathname()
  const esCoach   = inicial.rol === 'coach'
  const SECCIONES = esCoach ? COACH : ADMIN
  const base      = SECCIONES[0].href
  const [perfil,     setPerfil]     = useState(inicial)
  const [sinHorario, setSinHorario] = useState(0)
  const [sinPago,    setSinPago]    = useState(0)
  const [solicitudes, setSolicitudes] = useState(0)
  const { avisar, toast, cerrarToast } = useAviso()

  const refrescarAvisos = useCallback(async () => {
    const supabase = createClient()
    let alumnas = supabase.from('alumnos').select('id').eq('activo', true)
    if (esCoach) alumnas = alumnas.eq('coach_id', inicial.id)
    // Pagos y solicitudes son solo de la administración.
    const deAdmin = ruta => esCoach ? null : fetch(ruta).then(r => r.ok ? r.json() : null).catch(() => null)
    const [{ data: activas }, { data: horarios }, pagos, accesos] = await Promise.all([
      alumnas,
      supabase.from('alumno_horarios').select('alumno_id').eq('activo', true).is('fecha', null),
      deAdmin('/api/admin/pagos'),
      deAdmin('/api/admin/solicitudes'),
    ])
    const con = new Set((horarios || []).map(h => h.alumno_id))
    setSinHorario((activas || []).filter(a => !con.has(a.id)).length)
    if (pagos) setSinPago((pagos.alumnas || []).filter(a => a.estado !== 'al_dia').length)
    if (accesos) setSolicitudes(accesos.pendientes.length)
  }, [esCoach, inicial.id])

  useEffect(() => { refrescarAvisos() }, [refrescarAvisos])

  const valor = useMemo(
    () => ({ perfil, setPerfil, base, esCoach, sinHorario, sinPago, solicitudes, refrescarAvisos, avisar }),
    [perfil, base, esCoach, sinHorario, sinPago, solicitudes, refrescarAvisos, avisar]
  )

  const actual = SECCIONES.slice(1, 4).find(s => pathname.startsWith(s.href))
    || (pathname === base ? SECCIONES[0] : SECCIONES[4])
  const conAviso = { Alumnas: sinHorario > 0, Pagos: sinPago > 0, Más: solicitudes > 0 }

  return (
    <Ctx.Provider value={valor}>
      <Marco secciones={SECCIONES} actual={actual} conAviso={conAviso} toast={toast} cerrarToast={cerrarToast}>{children}</Marco>
    </Ctx.Provider>
  )
}
