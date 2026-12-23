'use client'
import { useCallback, useEffect, useState } from 'react'
import { DIAS } from '@/lib/constants'
import { coachEfectivo, nombreSlot } from '@/app/dashboard/_components/calendar/utils'
import { Avatar, BotonIcono, Cabecera, Cargando, Chip, Fila, Icono, Segmentos, Vacio } from '@/app/dashboard/_components/movil/ui'
import HojaClase from '@/app/dashboard/_components/movil/HojaClase'
import HojaExtra from '@/app/dashboard/_components/movil/HojaExtra'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'
import {
  DIA_LARGO, MES_CORTO, MES_LARGO, api, colorCoach, deIso, diaDe, hoyIso, iso, lunesDe, masDias, mayus, plural, primerNombre, tipoTexto,
} from '@/app/dashboard/_components/movil/util'

const CUPO = 16
const hhmm = c => c.hora?.slice(0, 5) || ''
const horasDe = clases => [...new Set(clases.map(hhmm))]

/** Clases que ocurren en `fecha`, ya resueltos cambios de la semana y coberturas. */
function clasesDelDia({ horarios, excepciones, traspasos }, fecha) {
  const dia = diaDe(fecha)
  if (!dia) return []
  const cubrir = h => {
    const t = coachEfectivo(h, fecha, traspasos)
    return t ? { ...h, coach_id: t.coach_destino_id, _coachOriginal: h.coach_id, coach: t.destino || h.coach, _cubiertoDe: h.coach?.nombre || null } : h
  }
  const regulares = horarios
    .filter(h => h.dia === dia && (!h.fecha || h.fecha === fecha))
    .filter(h => {
      const e = excepciones.find(x => x.alumno_horario_id === h.id && x.fecha_original === fecha)
      return !e || (!e.cancelado && !e.fecha_nueva && !e.hora_nueva)
    })
    .map(h => ({ ...cubrir(h), fechaStr: fecha }))
  const movidas = excepciones
    .filter(e => e.fecha_nueva === fecha && !e.cancelado)
    .flatMap(e => {
      const h = horarios.find(x => x.id === e.alumno_horario_id)
      return h ? [{ ...cubrir(h), hora: e.hora_nueva || h.hora, excepcion: e, fechaStr: e.fecha_original, _movida: true }] : []
    })
  return [...regulares, ...movidas].sort((a, b) => hhmm(a).localeCompare(hhmm(b)) || nombreSlot(a).localeCompare(nombreSlot(b)))
}

// También es el calendario de las coaches: parten viendo sus clases y pueden mirar el resto.
export default function Horarios() {
  const { perfil, esCoach } = usePanel()
  const [datos,   setDatos]   = useState(null)
  const [coaches, setCoaches] = useState([])
  const [error,   setError]   = useState('')
  const [vista,   setVista]   = useState('dia')
  const [coach,   setCoach]   = useState(esCoach ? perfil.id : '')
  const [abierta, setAbierta] = useState(null)
  const [extra,   setExtra]   = useState(false)
  const hoy = hoyIso()
  // Los domingos no hay clases: parte en el lunes siguiente.
  const [fecha, setFecha] = useState(() => diaDe(hoy) ? hoy : iso(masDias(deIso(hoy), 1)))

  const cargar = useCallback(async () => {
    try {
      const [d, c] = await Promise.all([api('/api/horarios'), api('/api/coaches')])
      setDatos(d); setCoaches(c); setError('')
    } catch (e) { setError(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const todasDe = f => datos ? clasesDelDia(datos, f) : []
  const clasesDe = f => todasDe(f).filter(c => !coach || c.coach_id === coach)

  const d = deIso(fecha), lunes = lunesDe(d), sabado = masDias(lunes, 5)
  const semana = DIAS.map((_, i) => masDias(lunes, i))
  const periodo = vista === 'mes' ? `${mayus(MES_LARGO[d.getMonth()])} ${d.getFullYear()}`
    : `${lunes.getDate()} ${MES_CORTO[lunes.getMonth()]} al ${sabado.getDate()} ${MES_CORTO[sabado.getMonth()]}`

  function mover(n) {
    if (vista !== 'mes') { setFecha(iso(masDias(d, 7 * n))); return }
    const primero = new Date(d.getFullYear(), d.getMonth() + n, 1)
    setFecha(iso(primero.getDay() === 0 ? masDias(primero, 1) : primero))
  }
  const irA = f => { setFecha(f); setVista('dia'); window.scrollTo(0, 0) }

  const delDia = clasesDe(fecha), delDiaTodas = todasDe(fecha)

  return (
    <>
      <Cabecera titulo={<b>Horarios</b>}
        accion={<BotonIcono icono="plus" nombre="Agregar clase extra" className="r" onClick={() => setExtra(true)} />}>
        <div style={{ display: 'flex', alignItems: 'center', margin: '2px -10px 6px' }}>
          <BotonIcono icono="left" nombre="Anterior" onClick={() => mover(-1)} />
          <b style={{ flex: 1, textAlign: 'center' }} aria-live="polite">{periodo}</b>
          <BotonIcono icono="right" nombre="Siguiente" onClick={() => mover(1)} />
        </div>
        {vista === 'dia' && (
          <div className="dias">
            {semana.map(x => {
              const f = iso(x)
              return (
                <button key={f} type="button" aria-pressed={f === fecha} aria-label={`${DIA_LARGO[x.getDay()]} ${x.getDate()}`} onClick={() => setFecha(f)}>
                  {mayus(DIA_LARGO[x.getDay()].slice(0, 3))}<b>{x.getDate()}</b>{clasesDe(f).length > 0 && <i />}
                </button>
              )
            })}
          </div>
        )}
      </Cabecera>

      <div className="cuerpo p" style={{ paddingTop: 14 }}>
        <Segmentos valor={vista} onCambio={setVista} opciones={[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']]} />
        <div className="x" style={{ marginTop: 12 }}>
          {fecha !== hoy && diaDe(hoy) && <Chip onClick={() => setFecha(hoy)}>Hoy</Chip>}
          {esCoach && <Chip activo={coach === perfil.id} onClick={() => setCoach(perfil.id)}>Mis clases</Chip>}
          <Chip activo={!coach} onClick={() => setCoach('')}>Todas</Chip>
          {coaches.filter(c => !esCoach || c.id !== perfil.id).map(c => (
            <Chip key={c.id} activo={coach === c.id} onClick={() => setCoach(c.id)}>
              <i style={{ background: colorCoach(coaches, c.id) }} />{primerNombre(c.nombre)}
            </Chip>
          ))}
        </div>
        {error && <p className="err" role="alert" style={{ marginTop: 14 }}>{error}</p>}
        {!datos ? !error && <Cargando /> : <>
          {vista === 'dia' && (delDia.length === 0
            ? <Vacio titulo="Sin clases este día"><p>Puedes agregar una clase extra con el botón +.</p></Vacio>
            : horasDe(delDia).map(h => (
              <div key={h}>
                <div className="hora">{h}<span className="g">{delDiaTodas.filter(c => hhmm(c) === h).length} de {CUPO} cupos</span></div>
                {delDia.filter(c => hhmm(c) === h).map(c => (
                  <Fila key={`${c.id}-${c.fechaStr}`} titulo={nombreSlot(c)} onClick={() => setAbierta(c)}
                    avatar={<Avatar nombre={nombreSlot(c)} color={colorCoach(coaches, c.coach_id)} />}
                    detalle={[tipoTexto(c.tipo), primerNombre(c.coach?.nombre), c._movida && 'Reagendada', c.fecha && (c.alumno ? 'Extra' : 'Invitada'),
                      c._cubiertoDe && `Cubre a ${primerNombre(c._cubiertoDe)}`].filter(Boolean).join(' · ')} />
                ))}
              </div>
            )))}

          {vista === 'semana' && <div style={{ marginTop: 6 }}>
            {semana.map(x => {
              const f = iso(x), c = clasesDe(f)
              return (
                <button key={f} type="button" className="row" onClick={() => irA(f)}>
                  <span className={`num ${f === hoy ? 'd' : ''}`}>{x.getDate()}</span>
                  <span className="m"><b>{mayus(DIA_LARGO[x.getDay()])}</b>
                    <span>{c.length ? horasDe(c).map(h => `${h} (${c.filter(y => hhmm(y) === h).length})`).join(', ') : 'Sin clases'}</span></span>
                  <b>{c.length}</b><Icono n="right" s={20} />
                </button>
              )
            })}
            <p className="g">Entre paréntesis, cuántas alumnas hay en cada hora.</p>
          </div>}

          {vista === 'mes' && <Mes d={d} hoy={hoy} contar={f => clasesDe(f).length} irA={irA} />}
        </>}
      </div>

      {abierta && <HojaClase slot={abierta} fecha={fecha} onCerrar={() => setAbierta(null)} onCambio={cargar} />}
      {extra && (
        <HojaExtra coaches={coaches} fecha={fecha} cupo={CUPO} ocupados={(f, h) => todasDe(f).filter(c => hhmm(c) === h).length}
          onCerrar={() => setExtra(false)} onGuardada={async f => { await cargar(); irA(f) }} />
      )}
    </>
  )
}

function Mes({ d, hoy, contar, irA }) {
  const y = d.getFullYear(), m = d.getMonth()
  const dias = new Date(y, m + 1, 0).getDate(), vacios = (new Date(y, m, 1).getDay() + 6) % 7
  return (
    <div style={{ marginTop: 12 }}>
      <div className="mes">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, i) => <span key={i} aria-hidden="true">{x}</span>)}
        {Array.from({ length: vacios }, (_, i) => <i key={`v${i}`} />)}
        {Array.from({ length: dias }, (_, i) => {
          const f = iso(new Date(y, m, i + 1)), n = contar(f)
          return (
            <button key={f} type="button" className={f === hoy ? 'h' : undefined} disabled={!diaDe(f)}
              aria-label={`${i + 1}: ${plural(n, 'clase')}`} onClick={() => irA(f)}>
              {i + 1}{n > 0 && <small>{n}</small>}
            </button>
          )
        })}
      </div>
      <p className="g" style={{ marginTop: 8 }}>El número chico es la cantidad de clases del día.</p>
    </div>
  )
}
