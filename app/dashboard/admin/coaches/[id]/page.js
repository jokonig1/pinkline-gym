'use client'
import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Avatar, Boton, BotonIcono, Cabecera, Cargando, Etiqueta, Fila, Vacio } from '@/app/dashboard/_components/movil/ui'
import HojaCoach from '@/app/dashboard/_components/movil/HojaCoach'
import { api, ok, planTexto } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'

export default function FichaCoach() {
  const router = useRouter()
  const { id } = useParams()
  const { perfil, avisar } = usePanel()
  const [coach,   setCoach]   = useState(undefined)
  const [alumnas, setAlumnas] = useState([])
  const [editar,  setEditar]  = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error,   setError]   = useState('')

  const cargar = useCallback(async () => {
    try {
      const [c, a] = await Promise.all([
        api('/api/coaches'),
        createClient().from('alumnos').select('id, nombre, plan, activo').eq('coach_id', id).order('nombre').then(ok),
      ])
      setCoach(c.find(x => x.id === id) || null); setAlumnas(a); setError('')
    } catch (e) { setError(e.message) }
  }, [id])
  useEffect(() => { cargar() }, [cargar])

  async function cambiarActiva(activo) {
    setOcupado(true)
    try {
      await api('/api/actualizar-coach', 'PATCH', { id, activo })
      await cargar(); avisar(activo ? 'Coach activada.' : 'Coach marcada inactiva.')
    } catch (e) { setError(e.message) }
    setOcupado(false)
  }

  const volver = () => router.push('/dashboard/admin/coaches')
  if (!coach) return (
    <>
      <Cabecera titulo="Coach" volver={volver} />
      <div className="cuerpo">
        {error ? <p className="err p" role="alert" style={{ marginTop: 20 }}>{error}</p>
          : coach === null ? <Vacio titulo="No encontramos a esta coach" /> : <Cargando />}
      </div>
    </>
  )

  const activas = alumnas.filter(a => a.activo).length
  return (
    <>
      <Cabecera titulo={<b>{coach.nombre}</b>} largo={coach.nombre.length > 22} sub={coach.email} volver={volver}
        accion={<BotonIcono icono="edit" nombre="Editar coach" className="r" onClick={() => setEditar(true)} />} />
      <div className="cuerpo p">
        {error && <p className="err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        <div className="cif" style={{ borderTop: 0 }}>
          <div><b>{activas}</b><span>{activas === 1 ? 'alumna activa' : 'alumnas activas'}</span></div>
          <div><b>{alumnas.length}</b><span>en total</span></div>
        </div>
        {id !== perfil.id && (
          <Boton tipo="sec_" ancho disabled={ocupado} style={{ marginTop: 16 }} onClick={() => cambiarActiva(coach.activo === false)}>
            {coach.activo === false ? 'Activar' : 'Marcar inactiva'}
          </Boton>
        )}
        <section className="sec">
          <h2 className="h3">Sus alumnas</h2>
          {alumnas.length === 0 && <p className="g">No tiene alumnas asignadas.</p>}
          {[...alumnas].sort((a, b) => b.activo - a.activo).map(a => (
            <Fila key={a.id} avatar={<Avatar nombre={a.nombre} />} titulo={a.nombre} detalle={planTexto(a.plan)}
              fin={!a.activo && <Etiqueta>Inactiva</Etiqueta>} onClick={() => router.push(`/dashboard/admin/alumnos/${a.id}`)} />
          ))}
        </section>
      </div>
      {editar && <HojaCoach coach={coach} onCerrar={() => setEditar(false)} onGuardada={cargar} />}
    </>
  )
}
