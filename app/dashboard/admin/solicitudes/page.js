'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { DIAS_POR_PLAN } from '@/lib/constants'
import AvisosCelular from '@/app/dashboard/_components/movil/AvisosCelular'
import EnviarAcceso from '@/app/dashboard/_components/movil/EnviarAcceso'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'
import { Avatar, Boton, Cabecera, Cargando, Etiqueta, Hoja, Segmentos, Selector, Vacio } from '@/app/dashboard/_components/movil/ui'
import { api, enlaceWhatsapp, fechaCorta, iso, primerNombre } from '@/app/dashboard/_components/movil/util'

function cuando(s) {
  const d = new Date(s), dia = iso(d), ayer = new Date()
  ayer.setDate(ayer.getDate() - 1)
  const hora = d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false })
  return `${dia === iso(new Date()) ? 'Hoy' : dia === iso(ayer) ? 'Ayer' : fechaCorta(dia)}, ${hora}`
}

export default function Solicitudes() {
  const router = useRouter()
  const { avisar, refrescarAvisos } = usePanel()
  const [datos,    setDatos]    = useState(null)
  const [coaches,  setCoaches]  = useState([])
  const [abierta,  setAbierta]  = useState(null)
  const [aceptada, setAceptada] = useState(null) // { alumna, token } o { alumna, correo } si ya puede entrar
  const [error,    setError]    = useState('')

  const cargar = useCallback(async () => {
    try { setDatos(await api('/api/admin/solicitudes')); setError('') } catch (e) { setError(e.message) }
  }, [])
  useEffect(() => { cargar(); api('/api/coaches').then(setCoaches).catch(() => {}) }, [cargar])

  const actualizar = () => { cargar(); refrescarAvisos() }

  async function compartir() {
    const url = `${window.location.origin}/acceso`, texto = 'Pide tu acceso a la app de Pinkline desde tu celular:'
    try {
      if (navigator.share) await navigator.share({ text: texto, url })
      else { await navigator.clipboard.writeText(`${texto} ${url}`); avisar('Enlace copiado. Pégalo en tu grupo.') }
    } catch (e) { if (e.name !== 'AbortError') avisar(`Copia este enlace: ${url}`) }
  }

  return (
    <>
      <Cabecera titulo={<b>Solicitudes</b>} sub="Personas que piden entrar a la app" volver={() => router.back()} />
      <div className="cuerpo p">
        <AvisosCelular como="caja" />
        {error && <p className="err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        {!datos ? !error && <Cargando /> : <>
          {datos.pendientes.map(s => (
            <button type="button" className="row" key={s.id} onClick={() => setAbierta(s)}>
              <Avatar nombre={s.nombre} />
              <span className="m"><b>{s.nombre}</b><span>{cuando(s.created_at)}</span></span>
              <Etiqueta tipo="av_">Revisar</Etiqueta>
            </button>
          ))}
          {!datos.pendientes.length && <Vacio titulo="Sin solicitudes"><p>Cuando alguien pida acceso, aparecerá aquí.</p></Vacio>}
          {datos.respondidas.length > 0 && (
            <section className="sec">
              <h2 className="h3">Respondidas</h2>
              {datos.respondidas.map(s => (
                <div className="row" key={s.id}>
                  <Avatar nombre={s.nombre} />
                  <span className="m"><b>{s.nombre}</b><span>{s.email}</span></span>
                  {s.estado === 'aceptada' ? <Etiqueta tipo="ok" icono="check">Aceptada</Etiqueta> : <Etiqueta>Rechazada</Etiqueta>}
                </div>
              ))}
            </section>
          )}
        </>}
        <div className="caja" style={{ marginTop: 24 }}>
          <b style={{ fontSize: 17 }}>Invita a tus alumnas</b>
          <p style={{ margin: '4px 0 14px' }}>Manda el enlace a tu grupo de WhatsApp. Cada una pide acceso desde su celular y tú solo aceptas.</p>
          <Boton tipo="ink" ancho onClick={compartir}>Compartir enlace</Boton>
        </div>
      </div>

      {abierta && (
        <Revisar solicitud={abierta} coaches={coaches} onCerrar={() => setAbierta(null)}
          onAceptada={r => { setAbierta(null); setAceptada(r); actualizar() }}
          onRechazada={s => {
            setAbierta(null); actualizar()
            avisar(`Solicitud de ${primerNombre(s.nombre)} rechazada.`, () =>
              api('/api/admin/solicitudes', 'PATCH', { id: s.id }).then(actualizar).catch(e => avisar(e.message)))
          }} />
      )}
      {aceptada && (
        <Hoja titulo="Alumna aceptada" onCerrar={() => setAceptada(null)}
          pie={<Boton tipo="sec_" ancho onClick={() => router.push(`/dashboard/admin/alumnos/${aceptada.alumna.id}`)}>Ver su ficha y poner su horario</Boton>}>
          {aceptada.token ? <EnviarAcceso {...aceptada} /> : <YaPuedeEntrar {...aceptada} />}
        </Hoja>
      )}
    </>
  )
}

/** Ella ya creó su contraseña al pedir acceso: solo falta que sepa que la aceptaron. */
function YaPuedeEntrar({ alumna, correo }) {
  const nombre = primerNombre(alumna.nombre)
  const texto  = `Hola, ${nombre}. Ya aceptamos tu acceso a la app de Pinkline. Entra con tu correo y la contraseña que creaste: ${window.location.origin}/login`
  return (
    <>
      <p style={{ marginBottom: 14 }}>{nombre} ya puede entrar con su correo y la contraseña que creó. {correo ? 'Le avisamos por correo.' : 'Avísale por WhatsApp.'}</p>
      {alumna.telefono && <a className={`btn w ${correo ? 'sec_' : 'pri'}`} href={enlaceWhatsapp(alumna.telefono, texto)} target="_blank" rel="noreferrer">{correo ? 'Avisarle también por WhatsApp' : 'Avisarle por WhatsApp'}</a>}
    </>
  )
}

function Revisar({ solicitud: s, coaches, onCerrar, onAceptada, onRechazada }) {
  const [tipo,    setTipo]    = useState('Semi Personalizado')
  const [plan,    setPlan]    = useState('3x/sem')
  const [coach,   setCoach]   = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error,   setError]   = useState('')

  async function responder(aceptar) {
    setOcupado(true); setError('')
    try {
      const r = await api('/api/admin/solicitudes', 'POST', { id: s.id, aceptar, ...(aceptar && { tipo_clase: tipo, plan, coach_id: coach || null }) })
      if (aceptar) onAceptada(r); else onRechazada(s)
    } catch (e) { setError(e.message); setOcupado(false) }
  }

  return (
    <Hoja titulo={s.nombre} onCerrar={onCerrar} error={error}
      pie={<div className="dos">
        <Boton tipo="pel" disabled={ocupado} onClick={() => responder(false)}>Rechazar</Boton>
        <Boton disabled={ocupado} onClick={() => responder(true)}>Aceptar</Boton>
      </div>}>
      <div className="caja dl" style={{ gridTemplateColumns: '1fr', marginBottom: 18 }}>
        <div><span>Correo</span><b>{s.email}</b></div>
        <div><span>WhatsApp</span><b>{s.telefono}</b></div>
      </div>
      <Segmentos titulo="Tipo de clase" valor={tipo} onCambio={setTipo} opciones={[['Semi Personalizado', 'Semi'], ['Personalizado', 'Personalizado']]} />
      <Segmentos titulo="Veces por semana" valor={plan} onCambio={setPlan} opciones={Object.keys(DIAS_POR_PLAN).map(p => [p, p[0]])} />
      <Selector titulo="Coach" value={coach} onChange={e => setCoach(e.target.value)}
        opciones={[['', 'Sin asignar'], ...coaches.filter(c => c.activo !== false).map(c => [c.id, c.nombre])]} />
      <p className="g">Acepta solo si la conoces. Ella completa su edad, altura, peso, salud y objetivo al entrar.</p>
    </Hoja>
  )
}
