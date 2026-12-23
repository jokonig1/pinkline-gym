'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { COLORES_COACH, DIAS, DIAS_LABEL } from '@/lib/constants'
import { BarraDato, Cabecera, Cargando, Chip, Icono, Segmentos } from '@/app/dashboard/_components/movil/ui'
import { MES_LARGO, api, fechaCorta, mayus, pesos, planTexto, plural } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'
import HojaCostos from './HojaCostos'

const pct = n => n === null || n === undefined ? '—' : `${n}%`
const Cifra = ({ valor, texto, children }) => <div><b>{valor}</b><span>{texto}</span>{children}</div>

export default function Metricas() {
  const router = useRouter()
  const { avisar } = usePanel()
  const [d,      setD]      = useState(null)
  const [vista,  setVista]  = useState('general')
  const [costos, setCostos] = useState(null)
  const [error,  setError]  = useState('')

  const cargar = useCallback(() => api('/api/admin/metricas').then(x => { setD(x); setError('') }).catch(e => setError(e.message)), [])
  useEffect(() => { cargar() }, [cargar])

  const hoy = new Date()
  return (
    <>
      <Cabecera titulo={<b>Métricas</b>} volver={() => router.push('/dashboard/admin/mas')} sub={mayus(`${MES_LARGO[hoy.getMonth()]} ${hoy.getFullYear()}`)} />
      <div className="cuerpo p" style={{ paddingTop: 14 }}>
        <Segmentos valor={vista} onCambio={setVista} opciones={[['general', 'General'], ['dinero', 'Dinero'], ['coaches', 'Coaches']]} />
        <div style={{ marginTop: 16 }}>
          {error && <p className="err" role="alert">{error}</p>}
          {!d ? !error && <Cargando /> : vista === 'general' ? <General d={d} /> : vista === 'dinero' ? <Dinero d={d} editar={setCostos} /> : <Coaches d={d} />}
        </div>
      </div>
      {costos && <HojaCostos tipo={costos} onCerrar={() => setCostos(null)} onGuardado={t => { avisar(t); cargar() }} />}
    </>
  )
}

function General({ d }) {
  const { alumnos, asistencia, excepciones } = d
  const max = d.capacidadMax ?? 300
  const planes = d.porPlan.filter(p => p.count > 0).sort((a, b) => b.count - a.count)
  return (
    <>
      <div className="cif">
        <Cifra valor={alumnos.activos} texto={`alumnas activas, ${plural(alumnos.inactivos, 'inactiva')}`} />
        <Cifra valor={alumnos.nuevosEsteMes} texto="nuevas este mes" />
        <Cifra valor={pct(d.tasaRetencion)} texto={`retención, de ${alumnos.total} históricas`} />
        <Cifra valor={d.clasesEstaSemana ?? 0} texto="clases realizadas en el mes" />
        <Cifra valor={excepciones.cancelaciones} texto="clases canceladas en el mes" />
        <Cifra valor={excepciones.reagendamientos} texto="clases reagendadas en el mes" />
      </div>
      <section className="sec">
        <h2 className="h3">Esta semana<span className="g" style={{ fontWeight: 400 }}>{fechaCorta(d.semana.inicio)} al {fechaCorta(d.semana.fin)}</span></h2>
        <BarraDato titulo="Asistencia" valor={pct(asistencia.tasa)} pct={asistencia.tasa} />
        <p className="g">{asistencia.total ? `${plural(asistencia.asistieron, 'asistencia')} y ${plural(asistencia.total - asistencia.asistieron, 'falta')}.` : 'Todavía no hay asistencias registradas.'}</p>
      </section>
      <section className="sec">
        <h2 className="h3">Ocupación</h2>
        <BarraDato titulo={`${alumnos.activos} de ${max} alumnas`} valor={pct(Math.round(alumnos.activos / max * 100))} pct={alumnos.activos / max * 100} />
        <Ocupacion porHora={d.ocupacionPorHora || []} porDiaHora={d.ocupacionPorDiaHora || []} cupo={d.capacidadPorBloque || 16} />
      </section>
      <section className="sec">
        <h2 className="h3">Planes</h2>
        {planes.length ? planes.map(p => <BarraDato key={p.plan} titulo={planTexto(p.plan)} valor={p.count} pct={p.count / planes[0].count * 100} />)
          : <p className="g">Sin datos todavía.</p>}
      </section>
      <section className="sec">
        <h2 className="h3">Rutinas anotadas</h2>
        <BarraDato titulo="Clases con su rutina" valor={pct(d.adherenciaRutina)} pct={d.adherenciaRutina} />
        <p className="g">{plural(d.sesionesRutina, 'rutina')} en {plural(d.asistieronMes ?? 0, 'clase asistida', 'clases asistidas')} este mes.</p>
      </section>
      <Meses historico={d.historico || []} titulo="Mes a mes" series={[
        ['acumulados', 'Alumnas'], ['nuevos', 'Nuevas'], ['clasesRealizadas', 'Clases'], ['inasistencias', 'Faltas'],
      ]} />
    </>
  )
}

function Ocupacion({ porHora, porDiaHora, cupo }) {
  const [dia, setDia] = useState('')
  const datos = dia ? porDiaHora.filter(x => x.dia === dia) : porHora
  return (
    <>
      <div className="x" style={{ margin: '14px -20px 12px' }}>
        <Chip activo={!dia} onClick={() => setDia('')}>Promedio</Chip>
        {DIAS.filter(x => porDiaHora.some(y => y.dia === x)).map(x => <Chip key={x} activo={dia === x} onClick={() => setDia(x)}>{DIAS_LABEL[x]}</Chip>)}
      </div>
      {datos.length === 0 ? <p className="g">Sin horarios asignados.</p>
        : datos.map(x => <BarraDato key={x.hora} titulo={x.hora} valor={`${x.count} de ${cupo}`} pct={x.count / cupo * 100}
            color={x.count >= cupo * .875 ? 'var(--marca)' : 'var(--muro)'} />)}
    </>
  )
}

function Dinero({ d, editar }) {
  const { ingresosMes: ing, ingresosMesAnterior: antes, puntoEquilibrio: pe, alumnos: { activos } } = d
  const cambio = antes > 0 ? Math.round((ing - antes) / antes * 100) : null
  const boton = k => <button type="button" className="lk" style={{ margin: 0 }} onClick={() => editar(k)}><Icono n="edit" s={18} />Editar</button>
  return (
    <>
      <div className="cif">
        <Cifra valor={pesos(ing)} texto={cambio === null ? 'ingresos del mes' : `ingresos del mes, ${Math.abs(cambio)}% ${cambio < 0 ? 'menos' : 'más'} que el anterior`} />
        <Cifra valor={pesos(d.margen)} texto={`margen, ${d.margenPct}% del ingreso`} />
        <Cifra valor={pesos(d.costosFijos)} texto="costos fijos">{boton('fijos')}</Cifra>
        <Cifra valor={pesos(d.costosVariables)} texto="costos variables">{boton('variables')}</Cifra>
      </div>
      <section className="sec">
        <h2 className="h3">Punto de equilibrio</h2>
        {pe === null ? <p className="g">Falta información para calcularlo.</p> : <>
          <BarraDato titulo={`Se necesitan ${plural(pe, 'alumna')}`} valor={`hay ${activos}`} pct={activos / (pe || 1) * 100} />
          <p className="g">{activos >= pe ? `Los costos están cubiertos, con ${activos - pe} de sobra.` : `Faltan ${pe - activos} para cubrir los costos.`}</p>
        </>}
      </section>
      <Meses historico={d.historico || []} titulo="Mes a mes" dinero series={[
        ['ingresos', 'Ingresos'], ['margen', 'Margen'], ['costos', 'Costos fijos'], ['costosVariables', 'Costos variables'],
      ]} />
    </>
  )
}

function Meses({ historico, series, titulo, dinero }) {
  const [k, setK] = useState(series[0][0])
  if (!historico.length) return null
  const v = historico.map(m => m[k] ?? 0), max = Math.max(...v.map(Math.abs), 1)
  const corto = n => dinero ? (n / 1e6).toLocaleString('es-CL', { maximumFractionDigits: 1 }) : n
  return (
    <section className="sec">
      <h2 className="h3">{titulo}</h2>
      <div className="x" style={{ marginBottom: 14 }}>{series.map(([x, t]) => <Chip key={x} activo={k === x} onClick={() => setK(x)}>{t}</Chip>)}</div>
      <div className="cols">
        {historico.map((m, i) => (
          <div key={m.key} className={i === historico.length - 1 ? 'h' : undefined}>
            {corto(v[i])}
            <i style={{ height: `${Math.abs(v[i]) / max * 74}%`, ...(v[i] < 0 && { background: 'var(--malb)', boxShadow: 'inset 0 0 0 2px var(--mal)' }) }} />
            <span>{mayus(m.mes)}</span>
          </div>
        ))}
      </div>
      {dinero && <p className="g" style={{ marginTop: 8 }}>En millones de pesos.{v.some(n => n < 0) && ' Con borde, los meses en rojo.'}</p>}
    </section>
  )
}

function Coaches({ d }) {
  if (!d.porCoach.length) return <p className="g">Sin datos todavía.</p>
  const max = Math.max(...d.porCoach.map(c => c.revenue || 0), 1)
  return d.porCoach.map((c, i) => (
    <section className="sec" key={c.nombre + i}>
      <BarraDato titulo={<b>{c.nombre}</b>} valor={plural(c.count, 'alumna')} pct={(c.revenue || 0) / max * 100}
        color={COLORES_COACH[Number(c.color ?? i) % COLORES_COACH.length].border} />
      <div className="dl" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div><span>Ingresos</span><b>{pesos(c.revenue)}</b></div>
        <div><span>Costo</span><b>{pesos(c.costo)}</b></div>
        <div><span>Margen</span><b>{pesos(c.margen)}</b></div>
      </div>
    </section>
  ))
}
