'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { nombreSlot } from '@/app/dashboard/_components/calendar/utils'
import { Avatar, BotonIcono, Cabecera, Cargando, Etiqueta, Icono, Vacio } from '@/app/dashboard/_components/movil/ui'
import CerrarSesion from '@/app/dashboard/_components/movil/CerrarSesion'
import HojaClase, { guardarAsistencia } from '@/app/dashboard/_components/movil/HojaClase'
import { DIA_LARGO, MES_LARGO, api, mayus, plural, primerNombre, tipoTexto } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'

// También es el inicio de las coaches (ver ../coach/page.js).
export default function Inicio() {
  const router = useRouter()
  const { perfil, base, sinHorario, sinPago, solicitudes, avisar } = usePanel()
  const [clases,      setClases]      = useState(null)
  const [asistencias, setAsistencias] = useState([])
  const [fecha,       setFecha]       = useState('')
  const [abierta,     setAbierta]     = useState(null)
  const [error,       setError]       = useState('')

  const cargar = useCallback(async () => {
    try {
      const d = await api(`/api/mis-clases-hoy?coach_id=${perfil.id}`)
      const lista = []
      // Si cubro a otro coach, la asistencia y la rutina de hoy quedan a mi nombre.
      const mia = h => ({ ...h, coach_id: perfil.id, _cubiertoDe: h.coach_id !== perfil.id ? h.coach?.nombre : null, coach: { nombre: perfil.nombre } })
      d.horarios.forEach(h => {
        const exc = d.excepciones.find(e => e.alumno_horario_id === h.id)
        if (exc?.cancelado || exc?.fecha_nueva) return
        lista.push({ ...mia(h), fechaStr: d.fechaHoy })
      })
      d.movidasHoy.forEach(e => lista.push({
        ...mia(e.horario), hora: e.hora_nueva || e.horario.hora, fechaStr: e.fecha_original, excepcion: e, _movida: true,
      }))
      setClases(lista.sort((a, b) => (a.hora || '').localeCompare(b.hora || '')))
      setAsistencias(d.asistencias); setFecha(d.fechaHoy); setError('')
    } catch (e) { setError(e.message) }
  }, [perfil.id, perfil.nombre])
  useEffect(() => { cargar() }, [cargar])

  const asistencia = c => asistencias.find(a => a.alumno_horario_id === c.id)
  const anotar     = a => setAsistencias(l => [...l.filter(x => x.id !== a.id), a])

  async function marcar(c, valor) {
    try { anotar(await guardarAsistencia(c, fecha, valor)); avisar(`${primerNombre(nombreSlot(c))}: ${valor ? 'asistió' : 'faltó'}.`) }
    catch (e) { avisar(e.message) }
  }

  const hoy   = new Date()
  const horas = [...new Set((clases || []).map(c => c.hora?.slice(0, 5)))]

  return (
    <>
      <Cabecera titulo={<>Hola, <b>{primerNombre(perfil.nombre)}</b></>}
        sub={mayus(`${DIA_LARGO[hoy.getDay()]} ${hoy.getDate()} de ${MES_LARGO[hoy.getMonth()]}`)}
        accion={<>
          <BotonIcono icono="web" nombre="Ver la página web" onClick={() => router.push('/?web=1')} />
          <BotonIcono icono="user" nombre="Mi perfil" onClick={() => router.push(`${base}/perfil`)} />
          <CerrarSesion className="r" />
        </>} />
      <div className="cuerpo p">
        {(solicitudes > 0 || sinPago > 0 || sinHorario > 0) && (
          <div className="sec" style={{ marginTop: 16 }}>
            {solicitudes > 0 && (
              <Link className="aviso" href="/dashboard/admin/solicitudes"><Icono n="key" />
                <span>{plural(solicitudes, 'persona pide', 'personas piden')} acceso a la app</span><Icono n="right" s={20} /></Link>
            )}
            {sinPago > 0 && (
              <Link className="aviso" href="/dashboard/admin/contabilidad"><Icono n="pay" />
                <span>{plural(sinPago, 'alumna no está', 'alumnas no están')} al día con el pago</span><Icono n="right" s={20} /></Link>
            )}
            {sinHorario > 0 && (
              <Link className="aviso" href={`${base}/alumnos?ver=sin-horario`}><Icono n="clock" />
                <span>{plural(sinHorario, 'alumna')} sin horario asignado</span><Icono n="right" s={20} /></Link>
            )}
          </div>
        )}
        <section className="sec">
          <h2 className="h3">Mis clases de hoy
            {clases?.length > 0 && <span className="g" style={{ fontWeight: 400 }}>{clases.filter(asistencia).length} de {clases.length} registradas</span>}
          </h2>
          {error && <p className="err" role="alert">{error}</p>}
          {!clases ? !error && <Cargando /> : clases.length === 0
            ? <Vacio titulo="Sin clases hoy"><p>Disfruta tu día libre.</p></Vacio>
            : horas.map(h => (
              <div key={h}>
                <div className="hora">{h}</div>
                {clases.filter(c => c.hora?.slice(0, 5) === h).map(c => {
                  const a = asistencia(c), nombre = nombreSlot(c)
                  return (
                    <div className="row" key={`${c.id}-${c.fechaStr}`}>
                      <button type="button" style={{ display: 'flex', gap: 12, alignItems: 'center', flex: 1, minHeight: 48 }}
                        onClick={() => setAbierta({ ...c, asistio: a ? a.asistio : null })}>
                        <Avatar nombre={nombre} />
                        <span className="m"><b>{nombre}</b>
                          <span>{tipoTexto(c.tipo)}{c._movida && ' · Reagendada'}{c.fecha && ' · Extra'}{c._cubiertoDe && ` · Cubres a ${primerNombre(c._cubiertoDe)}`}</span>
                        </span>
                        {a && (a.asistio ? <Etiqueta tipo="ok" icono="check">Asistió</Etiqueta> : <Etiqueta tipo="mal" icono="x">Faltó</Etiqueta>)}
                      </button>
                      {!a && <>
                        <BotonIcono icono="x" nombre={`Faltó ${nombre}`} style={{ background: 'var(--malb)', color: 'var(--mal)' }} onClick={() => marcar(c, false)} />
                        <BotonIcono icono="check" nombre={`Asistió ${nombre}`} style={{ background: 'var(--okb)', color: 'var(--ok)' }} onClick={() => marcar(c, true)} />
                      </>}
                    </div>
                  )
                })}
              </div>
            ))}
        </section>
      </div>
      {abierta && <HojaClase slot={abierta} fecha={fecha} onCerrar={() => setAbierta(null)} onCambio={cargar} onAsistencia={anotar} />}
    </>
  )
}
