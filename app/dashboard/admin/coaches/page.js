'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Avatar, BotonIcono, Cabecera, Cargando, Etiqueta, Fila } from '@/app/dashboard/_components/movil/ui'
import HojaCoach from '@/app/dashboard/_components/movil/HojaCoach'
import { api, colorCoach, ok, plural } from '@/app/dashboard/_components/movil/util'

export default function Coaches() {
  const router = useRouter()
  const [coaches, setCoaches] = useState(null)
  const [cuenta,  setCuenta]  = useState({})
  const [error,   setError]   = useState('')
  const [nueva,   setNueva]   = useState(() => new URLSearchParams(window.location.search).has('nueva'))

  const cargar = useCallback(async () => {
    try {
      const [c, a] = await Promise.all([api('/api/coaches'), createClient().from('alumnos').select('coach_id').eq('activo', true).then(ok)])
      const n = {}
      a.forEach(x => { if (x.coach_id) n[x.coach_id] = (n[x.coach_id] || 0) + 1 })
      setCoaches(c); setCuenta(n); setError('')
    } catch (e) { setError(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  return (
    <>
      <Cabecera titulo={<b>Coaches</b>} volver={() => router.push('/dashboard/admin/mas')}
        accion={<BotonIcono icono="plus" nombre="Nueva coach" className="r" onClick={() => setNueva(true)} />} />
      <div className="cuerpo p">
        {error && <p className="err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        {!coaches ? !error && <Cargando /> : coaches.map(c => (
          <Fila key={c.id} avatar={<Avatar nombre={c.nombre} color={colorCoach(coaches, c.id)} />} titulo={c.nombre}
            detalle={plural(cuenta[c.id] || 0, 'alumna activa', 'alumnas activas')} fin={c.activo === false && <Etiqueta>Inactiva</Etiqueta>}
            onClick={() => router.push(`/dashboard/admin/coaches/${c.id}`)} />
        ))}
      </div>
      {nueva && <HojaCoach onCerrar={() => setNueva(false)} onGuardada={cargar} />}
    </>
  )
}
