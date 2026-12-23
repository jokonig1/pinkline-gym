'use client'
import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { DIAS } from '@/lib/constants'
import { Boton, BotonIcono, Cabecera, Cargando, Etiqueta, Hoja, Icono, Vacio } from '@/app/dashboard/_components/movil/ui'
import FormAlumna from '@/app/dashboard/_components/movil/FormAlumna'
import FichaDatos from '@/app/dashboard/_components/movil/FichaDatos'
import EnviarAcceso from '@/app/dashboard/_components/movil/EnviarAcceso'
import HojaPago, { EtiquetaPago } from '@/app/dashboard/_components/movil/HojaPago'
import { api, ok, planTexto, esPersonalizado } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'

export default function FichaAlumna() {
  const router = useRouter()
  const { id } = useParams()
  const { avisar, refrescarAvisos } = usePanel()
  const [alumna,   setAlumna]   = useState(undefined)
  const [horarios, setHorarios] = useState([])
  const [sesiones, setSesiones] = useState([])
  const [coaches,  setCoaches]  = useState([])
  const [pago,     setPago]     = useState(null)
  const [hoja,     setHoja]     = useState(null)
  const [acceso,   setAcceso]   = useState(null)
  const [ocupado,  setOcupado]  = useState(false)
  const [error,    setError]    = useState('')

  const cargar = useCallback(async () => {
    const supabase = createClient()
    try {
      const [a, h, s, c, p] = await Promise.all([
        supabase.from('alumnos').select('*, coach:coach_id(nombre)').eq('id', id).maybeSingle().then(ok),
        supabase.from('alumno_horarios').select('id, dia, hora, tipo, coach_id').eq('alumno_id', id).eq('activo', true).is('fecha', null).then(ok),
        api(`/api/sesiones-rutina?alumno_id=${id}`),
        api('/api/coaches'),
        api('/api/admin/pagos'),
      ])
      setAlumna(a)
      setHorarios(h.sort((x, y) => DIAS.indexOf(x.dia) - DIAS.indexOf(y.dia) || (x.hora || '').localeCompare(y.hora || '')))
      setSesiones(s); setCoaches(c)
      setPago(p.alumnas.find(x => x.id === id) || null) // null si está inactiva
      setError('')
    } catch (e) { setError(e.message) }
  }, [id])
  useEffect(() => { cargar() }, [cargar])

  const volver = () => window.history.length > 1 ? router.back() : router.push('/dashboard/admin/alumnos')
  const abrir  = h => { setError(''); setHoja(h) }

  async function cambiarActiva(activo) {
    setOcupado(true); setError('')
    try {
      ok(await createClient().from('alumnos').update({ activo }).eq('id', id))
      setHoja(null); await cargar(); refrescarAvisos()
      avisar(activo ? 'Alumna activada.' : 'Alumna marcada inactiva.', () => cambiarActiva(!activo))
    } catch (e) { setError(e.message) }
    setOcupado(false)
  }

  async function darAcceso() {
    setOcupado(true); setError('')
    try { setAcceso(await api('/api/admin/enlace-acceso', 'POST', { alumno_id: id })); setHoja('acceso') }
    catch (e) { setError(e.message) }
    setOcupado(false)
  }

  async function eliminar() {
    setOcupado(true); setError('')
    try {
      const { cuentaBorrada } = await api('/api/eliminar-alumno', 'DELETE', { id })
      refrescarAvisos(); avisar(cuentaBorrada ? 'Alumna eliminada.' : 'Alumna eliminada, pero su cuenta de ingreso no se pudo borrar.')
      router.replace('/dashboard/admin/alumnos')
    } catch (e) { setError(e.message); setOcupado(false) }
  }

  if (!alumna) return (
    <>
      <Cabecera titulo="Ficha" volver={volver} />
      <div className="cuerpo">
        {error ? <p className="err p" role="alert" style={{ marginTop: 20 }}>{error}</p>
          : alumna === null ? <Vacio titulo="No encontramos a esta alumna"><p>Puede que la hayan eliminado.</p></Vacio> : <Cargando />}
      </div>
    </>
  )

  const [nombre, ...apellidos] = alumna.nombre.split(' ')
  return (
    <>
      <Cabecera titulo={<>{nombre} <b>{apellidos.join(' ')}</b></>} largo={alumna.nombre.length > 22} volver={volver}
        sub={`${esPersonalizado(alumna) ? 'Personalizado' : 'Semipersonalizado'}, ${planTexto(alumna.plan)}`}
        accion={<BotonIcono icono="more" nombre="Más opciones" className="r" onClick={() => abrir('menu')} />} />
      <div className="cuerpo p">
        {error && !hoja && <p className="err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          {alumna.activo ? <Etiqueta tipo="ok" icono="check">Activa</Etiqueta> : <Etiqueta>Inactiva</Etiqueta>}
          {pago && <><span className="g">Pago:</span><EtiquetaPago estado={pago.estado} /></>}
        </div>
        <div className={pago ? 'dos' : undefined} style={{ marginTop: 14 }}>
          {pago && <Boton onClick={() => abrir('pago')}><Icono n="pay" s={20} />Pago</Boton>}
          <Boton tipo="sec_" ancho onClick={() => abrir('editar')}><Icono n="edit" s={20} />Editar</Boton>
        </div>

        <FichaDatos alumna={alumna} horarios={horarios} sesiones={sesiones} onCambiarHorario={() => abrir('editar')} />
      </div>

      {hoja === 'editar' && <FormAlumna alumna={alumna} horarios={horarios} coaches={coaches} onCerrar={() => setHoja(null)} onGuardada={cargar} />}
      {(hoja === 'pago' || hoja === 'historial') && (
        <HojaPago alumna={pago || { id, nombre: alumna.nombre, estado: 'sin_registro', pago: null }}
          inicio={hoja} onCerrar={() => setHoja(null)} onCambio={cargar} />
      )}
      {hoja === 'acceso' && <Hoja titulo="Acceso a la app" onCerrar={() => setHoja(null)}><EnviarAcceso {...acceso} /></Hoja>}
      {hoja === 'menu' && (
        <Hoja titulo={alumna.nombre} onCerrar={() => setHoja(null)} error={error}>
          <div style={{ display: 'grid', gap: 10, paddingTop: 6 }}>
            <Boton tipo="sec_" ancho onClick={() => abrir('editar')}><Icono n="edit" s={20} />Editar datos y horario</Boton>
            <Boton tipo="sec_" ancho disabled={ocupado} onClick={darAcceso}><Icono n="key" s={20} />Enviar enlace para entrar</Boton>
            <Boton tipo="sec_" ancho onClick={() => abrir('historial')}><Icono n="list" s={20} />Historial de pagos</Boton>
            <Boton tipo="sec_" ancho disabled={ocupado} onClick={() => cambiarActiva(!alumna.activo)}>{alumna.activo ? 'Marcar inactiva' : 'Activar'}</Boton>
            <Boton tipo="pel" ancho onClick={() => abrir('eliminar')}><Icono n="trash" s={20} />Eliminar alumna</Boton>
          </div>
        </Hoja>
      )}
      {hoja === 'eliminar' && (
        <Hoja titulo={`¿Eliminar a ${alumna.nombre}?`} onCerrar={() => setHoja(null)} error={error}
          pie={<div style={{ display: 'grid', gap: 10 }}>
            {alumna.activo && <Boton tipo="sec_" ancho disabled={ocupado} onClick={() => cambiarActiva(false)}>Mejor marcarla inactiva</Boton>}
            <Boton tipo="pel" ancho disabled={ocupado} onClick={eliminar}>{ocupado ? 'Eliminando…' : 'Eliminar para siempre'}</Boton>
          </div>}>
          <p>También se borran sus pagos, asistencias, rutinas anotadas y horarios. No se puede deshacer. Si solo dejó de venir, márcala inactiva y conservas su historial.</p>
        </Hoja>
      )}
    </>
  )
}
