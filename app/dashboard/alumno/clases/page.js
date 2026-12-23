'use client'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAlumna } from '@/app/dashboard/_components/alumna/PanelAlumna'
import { BotonIcono, Cabecera, Etiqueta, Hoja, Icono, Segmentos, Vacio } from '@/app/dashboard/_components/movil/ui'
import {
  DIA_LARGO, MES_CORTO, MES_LARGO, clasesDelDia, deIso, fechaCorta, hoyIso, iso, lunesDe, masDias, mayus, planTexto, primerNombre, tipoTexto,
} from '@/app/dashboard/_components/movil/util'

export default function Pagina() {
  return <Suspense><MisClases /></Suspense>
}

function MisClases() {
  const { alumna, horarios, excepciones, asistencias, sesiones } = useAlumna()
  const inicial = useSearchParams().get('dia')
  const hoy = hoyIso()
  const pedido = /^\d{4}-\d{2}-\d{2}$/.test(inicial || '') ? inicial : null
  const [vista,   setVista]   = useState('semana')
  const [dia,     setDia]     = useState(pedido || hoy)
  const [abierto, setAbierto] = useState(pedido)

  // Al recargar o volver, que el día no se abra de nuevo.
  useEffect(() => { if (inicial) window.history.replaceState(null, '', window.location.pathname) }, [inicial])

  const d = deIso(dia), lunes = lunesDe(d), sabado = masDias(lunes, 5)
  const clases = f => clasesDelDia({ horarios, excepciones }, f)
  // La asistencia de una clase movida puede quedar con la fecha original o la nueva.
  const asistencia = (c, f) => asistencias.find(a => a.alumno_horario_id === c.id && [f, c.fechaOriginal].includes(a.fecha))
  const rutina = f => sesiones.find(s => s.fecha === f)
  const mover = n => setDia(iso(vista === 'mes' ? new Date(d.getFullYear(), d.getMonth() + n, 1) : masDias(d, 7 * n)))

  function Estado({ c, f }) {
    const a = asistencia(c, f)
    if (a) return a.asistio ? <Etiqueta tipo="ok" icono="check">Asistió</Etiqueta> : <Etiqueta tipo="mal" icono="x">Faltó</Etiqueta>
    return f <= hoy ? <Etiqueta>Pendiente</Etiqueta> : null
  }

  const primero = new Date(d.getFullYear(), d.getMonth(), 1), huecos = (primero.getDay() + 6) % 7
  const diasMes = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  const delDia  = abierto ? clases(abierto) : [], rutinaDia = abierto && rutina(abierto)

  return (
    <>
      <Cabecera titulo={<>Mis <b>clases</b></>} sub={planTexto(alumna.plan)}>
        <div style={{ display: 'flex', alignItems: 'center', margin: '4px -10px -8px' }}>
          <BotonIcono icono="left" nombre={vista === 'mes' ? 'Mes anterior' : 'Semana anterior'} onClick={() => mover(-1)} />
          <b style={{ flex: 1, textAlign: 'center' }} aria-live="polite">{vista === 'mes'
            ? `${mayus(MES_LARGO[d.getMonth()])} ${d.getFullYear()}`
            : `${lunes.getDate()} ${MES_CORTO[lunes.getMonth()]} al ${sabado.getDate()} ${MES_CORTO[sabado.getMonth()]}`}</b>
          <BotonIcono icono="right" nombre={vista === 'mes' ? 'Mes siguiente' : 'Semana siguiente'} onClick={() => mover(1)} />
        </div>
      </Cabecera>
      <div className="cuerpo p" style={{ paddingTop: 14 }}>
        {!horarios.length ? <Vacio titulo="Aún no tienes clases asignadas"><p>Tu coach o la administración pondrán tus días aquí.</p></Vacio> : <>
          <Segmentos opciones={[['semana', 'Semana'], ['mes', 'Mes']]} valor={vista} onCambio={setVista} />
          <div style={{ marginTop: 10 }}>
            {vista === 'semana' ? [0, 1, 2, 3, 4, 5].map(i => {
              const x = masDias(lunes, i), f = iso(x), cs = clases(f), r = rutina(f)
              return (
                <button type="button" className="row" key={f} onClick={() => setAbierto(f)}
                  style={f === hoy ? { background: 'var(--sup)', borderRadius: 16, padding: '10px 12px', margin: '0 -12px', width: 'calc(100% + 24px)', border: 0 } : undefined}>
                  <span className={`num ${f === hoy ? 'd' : ''}`} style={{ width: 42, height: 42, borderRadius: 21 }}>{x.getDate()}</span>
                  <span className="m"><b>{mayus(DIA_LARGO[x.getDay()])}{f === hoy && ', hoy'}</b>
                    <span>{cs.length ? cs.map(c => `${c.hora}${c.coach ? ` con ${primerNombre(c.coach.nombre)}` : ''}${c.movida ? ', reagendada' : ''}`).join(' y ') : 'Sin clase'}{r && `. ${r.rutina_nombre}`}</span>
                  </span>
                  {cs[0] && <Estado c={cs[0]} f={f} />}
                </button>
              )
            }) : (
              <div className="mes">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => <span key={i} aria-hidden="true">{x}</span>)}
                {Array.from({ length: huecos }, (_, i) => <i key={`h${i}`} />)}
                {Array.from({ length: diasMes }, (_, i) => {
                  const f = iso(new Date(d.getFullYear(), d.getMonth(), i + 1)), c = clases(f)[0], r = rutina(f), a = c && asistencia(c, f)
                  return (
                    <button type="button" key={f} className={f === hoy ? 'h' : ''} disabled={!c && !r} onClick={() => setAbierto(f)}
                      aria-label={`${i + 1}${c ? `, clase a las ${c.hora}` : ''}${a ? (a.asistio ? ', asististe' : ', faltaste') : ''}`}>
                      {i + 1}
                      {(c || r) && <small style={{ display: 'grid', placeItems: 'center', minHeight: 18 }}>{a ? <Icono n={a.asistio ? 'check' : 'x'} s={15} /> : c ? c.hora : <Icono n="pesa" s={15} />}</small>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <p className="g" style={{ marginTop: 14 }}>Para cambiar una clase, escríbele a tu coach.</p>
        </>}
      </div>
      {abierto && (
        <Hoja titulo={`${mayus(DIA_LARGO[deIso(abierto).getDay()])} ${fechaCorta(abierto)}`} onCerrar={() => setAbierto(null)}>
          {delDia.length === 0 && <p>No tienes clase este día.</p>}
          {delDia.map(c => (
            <div key={c.id} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <b style={{ fontSize: 19 }}>{c.hora}{c.coach && ` con ${primerNombre(c.coach.nombre)}`}</b><Estado c={c} f={abierto} />
              </div>
              <p className="g">{tipoTexto(c.tipo)}{c.movida && `. Reagendada desde el ${fechaCorta(c.fechaOriginal)}`}</p>
            </div>
          ))}
          {rutinaDia && <>
            <h3 className="h3" style={{ marginTop: 18 }}>{rutinaDia.rutina_nombre}</h3>
            {rutinaDia.ejercicios.map((e, i) => (
              <p key={i} style={{ marginBottom: 8 }}><b style={{ fontWeight: 600 }}>{e.nombre}</b><br />
                <span className="g">{e.series?.length ? e.series.map(s => `${s.peso ? `${s.peso} kg` : '—'} × ${s.reps || '—'}`).join(' · ') : 'Sin series anotadas'}</span></p>
            ))}
          </>}
        </Hoja>
      )}
    </>
  )
}
