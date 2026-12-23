'use client'
import { useEffect, useRef, useState } from 'react'
import { resolverEjercicio } from '../ejerciciosCatalogo'
import { Boton, BotonIcono, Cabecera, Campo, Cargando, Icono, Selector } from './ui'
import CampoEjercicio from './CampoEjercicio'
import { guardarBorrador, leerBorrador } from './borradorRutina'
import { DIA_LARGO, MES_LARGO, api, deIso, fechaCorta, mayus, normalizar, plural } from './util'

const vacia = () => ({ peso: '', reps: '', hecha: false })
const numero = v => v.replace(',', '.').replace(/[^\d.]/g, '').slice(0, 6)

/**
 * Anotar la rutina de una clase: se elige una plantilla (o se crea una) y cada
 * serie lista carga un disco en la barra. Se guardan solo las series hechas.
 *
 * Con `propia` la anota la misma alumna, en su pantalla completa: puede no tener
 * coach, repite rutinas suyas, no crea plantillas para la coach y cada serie lista
 * se guarda sola (además queda un borrador en el teléfono con lo que falta).
 */
export default function RegistroRutina({ alumnoId, coachId, alumnoHorarioId, fecha, onGuardado, propia = false, historial = [] }) {
  const [plantillas, setPlantillas] = useState([])
  const [rutina,     setRutina]     = useState(null) // { id, nombre }; id null = nueva
  const [eligiendo,  setEligiendo]  = useState(false)
  const [ejercicios, setEjercicios] = useState([])
  const [anterior,   setAnterior]   = useState(null)
  const [abierto,    setAbierto]    = useState(0)
  const [notas,      setNotas]      = useState('')
  const [cargando,   setCargando]   = useState(true)
  const [guardando,  setGuardando]  = useState(false)
  const [guardada,   setGuardada]   = useState(false)
  const [error,      setError]      = useState('')
  const version  = useRef(0)     // cambia con cada edición: lo guardado puede ya no ser lo último
  const autoguardar = useRef(false)
  const cola     = useRef(Promise.resolve())
  const base     = useRef(null)  // lo último que devolvió el servidor, para saber si alguien más lo cambió

  useEffect(() => {
    let vigente = true
    Promise.all([
      coachId ? api(`/api/rutinas-predefinidas?coach_id=${coachId}`) : [],
      alumnoId ? api(`/api/sesiones-rutina?alumno_id=${alumnoId}&fecha_desde=${fecha}&fecha_hasta=${fecha}`) : [],
    ]).then(([pl, ses]) => {
      if (!vigente) return
      setPlantillas(pl)
      const s = ses.find(x => x.alumno_horario_id === alumnoHorarioId) || ses[0]
      const b = propia && leerBorrador(alumnoId, fecha)
      if (b && b.base === (s ? JSON.stringify(s.ejercicios) : null)) {
        base.current = b.base
        setRutina(b.rutina); setEjercicios(b.ejercicios); setNotas(b.notas); setGuardada(b.guardada)
        setAbierto(b.ejercicios.findIndex(e => e.series.some(x => !x.hecha)))
        setAnterior(b.anterior || null)
      } else if (s) {
        base.current = JSON.stringify(s.ejercicios)
        setRutina({ id: s.rutina_predefinida_id, nombre: s.rutina_nombre, existente: true })
        setEjercicios((s.ejercicios || []).map(e => ({
          nombre: e.nombre,
          series: e.series?.length ? e.series.map(x => ({ peso: x.peso ?? '', reps: x.reps ?? '', hecha: !!(x.reps || x.peso) })) : [vacia()],
        })))
        setNotas(s.notas || ''); setGuardada(true); setAbierto(-1)
      }
    }).catch(e => vigente && setError(e.message)).finally(() => vigente && setCargando(false))
    return () => { vigente = false }
  }, [alumnoId, coachId, alumnoHorarioId, fecha, propia])

  // Si se apaga la pantalla o se cierra la app, la rutina sigue donde iba.
  useEffect(() => {
    if (propia && rutina && !cargando) guardarBorrador(alumnoId, fecha, { rutina, ejercicios, notas, guardada, anterior, base: base.current })
  }, [propia, alumnoId, fecha, rutina, ejercicios, notas, guardada, anterior, cargando])

  useEffect(() => {
    if (!autoguardar.current) return
    autoguardar.current = false
    if (rutina?.nombre.trim()) guardar()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al marcar una serie
  }, [ejercicios])

  const editar = fn => { version.current++; setGuardada(false); setEjercicios(fn) }
  const editarEj = (i, fn) => editar(l => l.map((e, k) => k === i ? fn(e) : e))
  const editarSerie = (i, j, c) => editarEj(i, e => ({ ...e, series: e.series.map((s, k) => k === j ? { ...s, ...c } : s) }))

  async function elegir(id) {
    version.current++
    setEligiendo(false); setError(''); setGuardada(false); setAbierto(0); if (propia) setNotas('')
    if (id === 'nueva') { setRutina({ id: null, nombre: '' }); setAnterior(null); setEjercicios([{ nombre: '', series: [vacia()] }]); return }
    const r = plantillas.find(x => x.id === id) || historial.find(x => x.id === id)
    if (!r) return
    const nombre = r.rutina_nombre || r.nombre
    let ultima = r.rutina_nombre ? r : null
    if (alumnoId && !ultima) ultima = await api(`/api/sesiones-rutina?alumno_id=${alumnoId}&rutina_nombre=${encodeURIComponent(nombre)}`).catch(() => null)
    setAnterior(ultima)
    setRutina(r.rutina_nombre ? { id: null, nombre, existente: true } : { id: r.id, nombre })
    setEjercicios((r.ejercicios || []).map(e => {
      const previas = ultima?.ejercicios?.find(x => x.nombre === e.nombre)?.series
      return { nombre: e.nombre, series: previas?.length ? previas.map(s => ({ peso: s.peso ?? '', reps: s.reps ?? '', hecha: false })) : [vacia(), vacia(), vacia()] }
    }))
  }

  function marcar(i, j) {
    const ej = ejercicios[i], s = ej.series[j]
    if (!s.hecha && !String(s.reps).trim()) { setError(propia ? 'Anota cuántas repeticiones hiciste.' : 'Anota cuántas repeticiones hizo.'); return }
    if (propia && !ej.nombre.trim()) { setError('Escribe el nombre del ejercicio.'); return }
    if (propia && !rutina.nombre.trim()) { setError('Ponle un nombre a la rutina.'); return }
    autoguardar.current = propia
    setError('')
    // La serie siguiente parte con el mismo peso y repeticiones.
    editarEj(i, e => ({ ...e, series: e.series.map((x, k) =>
      k === j ? { ...x, hecha: !x.hecha }
      : k === j + 1 && !s.hecha && !x.hecha && x.reps === '' && x.peso === '' ? { ...x, peso: s.peso, reps: s.reps } : x) }))
    if (!s.hecha && ej.series.every((x, k) => k === j || x.hecha) && i + 1 < ejercicios.length) setAbierto(i + 1)
  }

  // En orden: dos guardados a la vez podrían crear la sesión dos veces.
  const guardar = () => { cola.current = cola.current.then(enviar) }

  async function enviar() {
    setError('')
    if (!rutina.nombre.trim()) { setError('Ponle un nombre a la rutina.'); return }
    const conNombre = ejercicios.filter(e => e.nombre.trim())
    if (!conNombre.length) { setError('Agrega al menos un ejercicio.'); return }
    const mia = version.current
    setGuardando(true)
    try {
      const listos = propia
        ? conNombre.map(e => ({ ...e, nombre: e.nombre.trim() }))
        : await Promise.all(conNombre.map(async e => ({ ...e, nombre: (await resolverEjercicio(e.nombre.trim()))?.nombre || e.nombre.trim() })))
      let id = rutina.id
      if (!id && !rutina.existente && !propia) {
        const nueva = await api('/api/rutinas-predefinidas', 'POST', {
          coach_id: coachId, nombre: rutina.nombre.trim(), ejercicios: listos.map((e, orden) => ({ nombre: e.nombre, orden })),
        })
        id = nueva.id
        setPlantillas(p => [...p, nueva]); setRutina({ id, nombre: nueva.nombre })
      }
      const sesion = await api('/api/sesiones-rutina', 'POST', {
        alumno_id: alumnoId || null, coach_id: coachId || null, alumno_horario_id: alumnoHorarioId, fecha,
        rutina_nombre: rutina.nombre.trim(), rutina_predefinida_id: id || null, notas: notas.trim() || null,
        ejercicios: listos.map(e => ({ nombre: e.nombre, series: e.series.filter(s => s.hecha).map(({ peso, reps }) => ({ peso, reps })) })),
      })
      base.current = JSON.stringify(sesion.ejercicios)
      if (mia === version.current) setGuardada(true)
      onGuardado?.(sesion)
    } catch (e) { setError(e.message) }
    setGuardando(false)
  }

  if (cargando) return propia
    ? <><Cabecera titulo={<>Mi <b>rutina</b></>} /><div className="cuerpo"><Cargando /></div></>
    : <p className="g" role="status">Cargando rutina…</p>

  const hechas = ejercicios.reduce((n, e) => n + e.series.filter(s => s.hecha).length, 0)
  const total  = ejercicios.reduce((n, e) => n + e.series.length, 0)

  const barra = (
    <div className="barra" style={propia ? undefined : { '--hd': 'var(--bg)' }} role="img" aria-label={`${hechas} de ${total} series listas`}>
      {ejercicios.map((e, i) => (
        <span key={i}>{e.series.map((s, j) => <i key={j} className={s.hecha ? 'd n' : ''} />)}</span>
      ))}
    </div>
  )

  const cuerpo = (
    <div>
      {!propia && <h3 className="h3">Rutina de hoy
        {rutina && !eligiendo && <button type="button" className="lk" onClick={() => setEligiendo(true)}>Cambiar</button>}
      </h3>}
      {!propia && (!rutina || eligiendo) && (
        <Selector titulo="Elige una rutina para anotar las series" value="" onChange={e => elegir(e.target.value)}
          opciones={[['', 'Elegir rutina'], ...plantillas.map(p => [p.id, p.nombre]), ['nueva', '+ Crear una nueva']]} />
      )}
      {error && <p className="err" role="alert">{error}</p>}

      {rutina && !eligiendo && <>
        {!rutina.id && !rutina.existente
          ? <Campo titulo="Nombre de la rutina" placeholder="Ej: Piernas" value={rutina.nombre} maxLength={200}
              onChange={e => { version.current++; setGuardada(false); setRutina(r => ({ ...r, nombre: e.target.value })) }} />
          : propia ? null : <p><b>{rutina.nombre}</b>{anterior && <span className="g">. Última vez: {fechaCorta(anterior.fecha)}</span>}</p>}

        {!propia && barra}

        {ejercicios.map((e, i) => {
          const n = e.series.filter(s => s.hecha).length, activa = e.series.findIndex(s => !s.hecha)
          const previas = anterior?.ejercicios?.find(x => x.nombre === e.nombre)?.series
          return (
            <div className="ej" key={i}>
              <button type="button" className="cab" aria-expanded={abierto === i} onClick={() => setAbierto(abierto === i ? -1 : i)}>
                <span className={`num ${activa < 0 ? 'd' : ''}`}>{activa < 0 ? <Icono n="check" s={18} /> : i + 1}</span>
                <span className="m"><b>{e.nombre || 'Ejercicio nuevo'}</b><span>{n} de {e.series.length} series</span></span>
                <Icono n={abierto === i ? 'up' : 'down'} s={20} />
              </button>
              {abierto === i && <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 44px', gap: 6, margin: '4px 0 8px' }}>
                  <CampoEjercicio valor={e.nombre} etiqueta={`Ejercicio ${i + 1}`} onCambio={v => editarEj(i, x => ({ ...x, nombre: v }))} />
                  <BotonIcono icono="trash" nombre="Quitar ejercicio" onClick={() => editar(l => l.filter((_, k) => k !== i))} />
                </div>
                {e.series.map((s, j) => j === activa ? (
                  <div className="act" key={j}>
                    <div className="g"><b>Serie {j + 1}</b>{previas?.[j] && <span>Antes: {previas[j].peso || '—'} kg × {previas[j].reps || '—'}</span>}</div>
                    <Ajuste unidad="kg"   paso={2.5} valor={s.peso} nombre={`Peso, serie ${j + 1}`} onCambio={v => editarSerie(i, j, { peso: v })} />
                    <Ajuste unidad="reps" paso={1}   valor={s.reps} nombre={`Repeticiones, serie ${j + 1}`} onCambio={v => editarSerie(i, j, { reps: v })} />
                    <Boton ancho onClick={() => marcar(i, j)}><Icono n="check" s={20} />Serie lista</Boton>
                  </div>
                ) : (
                  <button type="button" className="sr_" key={j} disabled={!s.hecha} onClick={() => marcar(i, j)}
                    aria-label={s.hecha ? `Corregir serie ${j + 1}` : undefined}>
                    <span className="g">{j + 1}</span>
                    <b>{s.reps || s.peso ? `${s.peso || '—'} kg × ${s.reps || '—'}` : 'Pendiente'}</b>
                    {s.hecha && <Icono n="edit" s={18} />}
                  </button>
                ))}
                <div style={{ display: 'flex', gap: 20 }}>
                  <button type="button" className="lk" style={{ margin: 0 }}
                    onClick={() => editarEj(i, x => ({ ...x, series: [...x.series, { ...(x.series.at(-1) || vacia()), hecha: false }] }))}>
                    <Icono n="plus" s={18} />Serie
                  </button>
                  {e.series.length > 1 && (
                    <button type="button" className="lk" style={{ margin: 0 }}
                      onClick={() => editarEj(i, x => ({ ...x, series: x.series.slice(0, -1) }))}>
                      <Icono n="minus" s={18} />Quitar última
                    </button>
                  )}
                </div>
              </>}
            </div>
          )
        })}

        <button type="button" className="lk" style={{ margin: '4px 0 10px' }}
          onClick={() => { editar(l => [...l, { nombre: '', series: [vacia()] }]); setAbierto(ejercicios.length) }}>
          <Icono n="plus" s={18} />Agregar ejercicio
        </button>
        <Campo area titulo="Notas (opcional)" value={notas} maxLength={1000} style={{ minHeight: 72 }}
          onChange={e => { version.current++; setGuardada(false); setNotas(e.target.value) }} />
        <Boton ancho disabled={guardando || guardada} onClick={guardar}>
          {guardando ? 'Guardando…' : guardada ? <><Icono n="check" s={20} />Rutina guardada</> : 'Guardar rutina'}
        </Boton>
      </>}
    </div>
  )
  if (!propia) return cuerpo

  const d = deIso(fecha), hoy = mayus(`${DIA_LARGO[d.getDay()]} ${d.getDate()} de ${MES_LARGO[d.getMonth()]}`)
  if (!rutina || eligiendo) return (
    <>
      <Cabecera titulo={<>Mi <b>rutina</b></>} sub={hoy} volver={eligiendo ? () => setEligiendo(false) : undefined} />
      <ElegirRutina plantillas={plantillas} historial={historial} onElegir={elegir} hechas={hechas} error={error} />
    </>
  )
  return (
    <>
      <Cabecera titulo={<b>{rutina.nombre || 'Rutina nueva'}</b>} largo={rutina.nombre.length > 18}
        sub={`${hoy}${anterior ? `. Última vez: ${fechaCorta(anterior.fecha)}` : ''}`}
        accion={<BotonIcono icono="swap" nombre="Cambiar de rutina" className="r" onClick={() => setEligiendo(true)} />}>
        {total > 0 && <div style={{ marginTop: 8 }}>
          {barra}
          <p style={{ fontWeight: 600 }}>{hechas === total ? '¡Barra completa!' : `${hechas} de ${total} series`}</p>
        </div>}
      </Cabecera>
      <div className="cuerpo p" style={{ paddingTop: 12 }}>
        {cuerpo}
      </div>
    </>
  )
}

function ElegirRutina({ plantillas, historial, onElegir, hechas, error }) {
  const nombres = new Set(plantillas.map(p => normalizar(p.nombre)))
  const mias = historial.filter(s => {
    const n = normalizar(s.rutina_nombre)
    return !nombres.has(n) && s.ejercicios?.length && nombres.add(n)
  }).slice(0, 10)
  const fila = (id, nombre, ejercicios, detalle) => (
    <button type="button" className="row" key={id} onClick={() => onElegir(id)}>
      <span className="av"><Icono n="pesa" /></span>
      <span className="m"><b>{nombre}</b><span>{plural((ejercicios || []).length, 'ejercicio')}{detalle}</span></span>
      <Icono n="right" s={20} />
    </button>
  )
  return (
    <div className="cuerpo p">
      {error && <p className="err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
      {hechas > 0 && <p className="aviso" style={{ marginTop: 16 }}><Icono n="alert" /><span>Si eliges otra, reemplaza las {plural(hechas, 'serie')} que anotaste hoy.</span></p>}
      <section className="sec">
        <h2 className="h3">¿Qué entrenas hoy?</h2>
        <Boton ancho onClick={() => onElegir('nueva')}><Icono n="plus" s={20} />Crear una rutina</Boton>
      </section>
      {plantillas.length > 0 && <section className="sec"><h2 className="h3">De tu coach</h2>{plantillas.map(p => fila(p.id, p.nombre, p.ejercicios))}</section>}
      {mias.length > 0 && <section className="sec"><h2 className="h3">Repetir una tuya</h2>{mias.map(s => fila(s.id, s.rutina_nombre, s.ejercicios, `, última vez el ${fechaCorta(s.fecha)}`))}</section>}
    </div>
  )
}

function Ajuste({ valor, onCambio, paso, unidad, nombre }) {
  const mover = d => onCambio(String(Math.max(0, Math.round(((parseFloat(valor) || 0) + d) * 100) / 100)))
  return (
    <div className="st">
      <button type="button" aria-label={`${nombre}: menos`} onClick={() => mover(-paso)}><Icono n="minus" s={24} /></button>
      <label>
        <input inputMode="decimal" maxLength={6} value={valor} placeholder="0" aria-label={nombre} onChange={e => onCambio(numero(e.target.value))} />{unidad}
      </label>
      <button type="button" aria-label={`${nombre}: más`} onClick={() => mover(paso)}><Icono n="plus" s={24} /></button>
    </div>
  )
}
