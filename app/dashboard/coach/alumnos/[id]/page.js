'use client'
import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { DIAS } from '@/lib/constants'
import { Boton, BotonIcono, Cabecera, Cargando, Etiqueta, Hoja, Icono, Vacio } from '@/app/dashboard/_components/movil/ui'
import FichaDatos from '@/app/dashboard/_components/movil/FichaDatos'
import FormAlumna from '@/app/dashboard/_components/movil/FormAlumna'
import { api, esPersonalizado, planTexto, primerNombre } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'

/** Ficha para la coach. Si solo está cubriendo a otra (`soloLectura`), puede verla pero no cambiarla. */
export default function FichaCoach() {
  const router = useRouter()
  const { id } = useParams()
  const { avisar, refrescarAvisos } = usePanel()
  const [ficha,    setFicha]    = useState(null) // { alumno, horarios, soloLectura }
  const [sesiones, setSesiones] = useState([])
  const [hoja,     setHoja]     = useState(null)
  const [ocupado,  setOcupado]  = useState(false)
  const [error,    setError]    = useState('')

  const cargar = useCallback(async () => {
    try {
      const [f, s] = await Promise.all([api(`/api/alumno/detalle?id=${id}`), api(`/api/sesiones-rutina?alumno_id=${id}`)])
      f.horarios.sort((x, y) => DIAS.indexOf(x.dia) - DIAS.indexOf(y.dia) || (x.hora || '').localeCompare(y.hora || ''))
      setFicha(f); setSesiones(s); setError('')
    } catch (e) { setError(e.message) }
  }, [id])
  useEffect(() => { cargar() }, [cargar])

  const volver = () => window.history.length > 1 ? router.back() : router.push('/dashboard/coach/alumnos')
  const abrir  = h => { setError(''); setHoja(h) }

  async function cambiarActiva(activo) {
    setOcupado(true); setError('')
    try {
      await api('/api/alumno/actualizar', 'POST', { id, activo })
      setHoja(null); await cargar(); refrescarAvisos()
      avisar(activo ? 'Alumna activada.' : 'Alumna marcada inactiva.', () => cambiarActiva(!activo))
    } catch (e) { setError(e.message) }
    setOcupado(false)
  }

  if (!ficha) return (
    <>
      <Cabecera titulo="Ficha" volver={volver} />
      <div className="cuerpo">
        {error ? <Vacio titulo="No puedes ver esta ficha"><p>{error}. Solo se abren las de tus alumnas y las que estás cubriendo hoy.</p></Vacio> : <Cargando />}
      </div>
    </>
  )

  const { alumno: alumna, horarios, soloLectura } = ficha
  const [nombre, ...apellidos] = alumna.nombre.split(' ')
  return (
    <>
      <Cabecera titulo={<>{nombre} <b>{apellidos.join(' ')}</b></>} largo={alumna.nombre.length > 22} volver={volver}
        sub={`${esPersonalizado(alumna) ? 'Personalizado' : 'Semipersonalizado'}, ${planTexto(alumna.plan)}`}
        accion={!soloLectura && <BotonIcono icono="more" nombre="Más opciones" className="r" onClick={() => abrir('menu')} />} />
      <div className="cuerpo p">
        {error && !hoja && <p className="err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
          {alumna.activo ? <Etiqueta tipo="ok" icono="check">Activa</Etiqueta> : <Etiqueta>Inactiva</Etiqueta>}
          {soloLectura && <Etiqueta tipo="av_">Cubriendo</Etiqueta>}
        </div>
        {soloLectura
          ? <p className="g" style={{ marginTop: 14 }}>Es alumna de {primerNombre(alumna.coach?.nombre) || 'otra coach'}. Mientras la cubres puedes ver su ficha, pero no cambiarla.</p>
          : <Boton tipo="sec_" ancho style={{ marginTop: 14 }} onClick={() => abrir('editar')}><Icono n="edit" s={20} />Editar</Boton>}
        <FichaDatos alumna={alumna} horarios={horarios} sesiones={sesiones} soloVer={soloLectura}
          onCambiarHorario={soloLectura ? undefined : () => abrir('editar')} />
      </div>

      {hoja === 'editar' && <FormAlumna alumna={alumna} horarios={horarios} coaches={[]} onCerrar={() => setHoja(null)} onGuardada={cargar} />}
      {hoja === 'menu' && (
        <Hoja titulo={alumna.nombre} onCerrar={() => setHoja(null)} error={error}>
          <div style={{ display: 'grid', gap: 10, paddingTop: 6 }}>
            <Boton tipo="sec_" ancho onClick={() => abrir('editar')}><Icono n="edit" s={20} />Editar datos y horario</Boton>
            <Boton tipo="sec_" ancho disabled={ocupado} onClick={() => cambiarActiva(!alumna.activo)}>{alumna.activo ? 'Marcar inactiva' : 'Activar'}</Boton>
          </div>
        </Hoja>
      )}
    </>
  )
}
