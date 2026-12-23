'use client'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ALIMENTOS, MOMENTOS } from '@/lib/alimentos'
import { useAlumna } from '@/app/dashboard/_components/alumna/PanelAlumna'
import HojaDieta, { useCampos } from '@/app/dashboard/_components/alumna/HojaDieta'
import { MACROS, sumar, textoMeta } from '@/app/dashboard/_components/alumna/comidas'
import { Boton, BotonIcono, Buscador, Cabecera, Campo, Cargando, Hoja, Icono } from '@/app/dashboard/_components/movil/ui'
import { useGuardado } from '@/app/dashboard/_components/movil/useGuardado'
import { aNumero, api, dec, deIso, fechaCorta, hoyIso, iso, masDias, mil, normalizar, plural } from '@/app/dashboard/_components/movil/util'

const nombreMomento = k => MOMENTOS.find(m => m[0] === k)[1].toLowerCase()

export default function Pagina() {
  return <Suspense><MiComida /></Suspense>
}

function MiComida() {
  const { avisar } = useAlumna()
  const hoy = hoyIso(), ayer = iso(masDias(deIso(hoy), -1))
  const pedido = useSearchParams().get('agregar')
  const [fecha,     setFecha]     = useState(hoy)
  const [comidas,   setComidas]   = useState(null)
  const [anteriores, setAnteriores] = useState([])
  const [dieta,     setDieta]     = useState(null)
  const [recientes, setRecientes] = useState([])
  const [hoja,      setHoja]      = useState(() => MOMENTOS.some(m => m[0] === pedido) ? { tipo: 'agregar', momento: pedido } : null)
  const [error,     setError]     = useState('')
  const [repitiendo, setRepitiendo] = useState(false)

  useEffect(() => {
    let vigente = true
    setComidas(null); setError('')
    Promise.all([api(`/api/alumno/comidas?fecha=${fecha}`), api(`/api/alumno/comidas?fecha=${iso(masDias(deIso(fecha), -1))}`)])
      .then(([c, a]) => { if (vigente) { setComidas(c); setAnteriores(a) } })
      .catch(e => vigente && setError(e.message))
    return () => { vigente = false }
  }, [fecha])
  // Al recargar o volver, que la hoja no se abra de nuevo.
  useEffect(() => { if (pedido) window.history.replaceState(null, '', window.location.pathname) }, [pedido])
  const cargarRecientes = useCallback(() => api('/api/alumno/comidas?recientes=1').then(setRecientes).catch(() => {}), [])
  useEffect(() => { api('/api/alumno/dieta').then(setDieta).catch(e => setError(e.message)); cargarRecientes() }, [cargarRecientes])

  // Si mientras se guarda cambió de día, la lista de ese día no se toca.
  const enDia = fn => setComidas(l => l && fn(l))
  async function quitar(ids) {
    for (const id of ids) await api(`/api/alumno/comidas?id=${id}`, 'DELETE')
    enDia(l => l.filter(c => !ids.includes(c.id)))
  }
  const deshacer = fn => () => fn().catch(e => avisar(e.message))

  async function agregar(momento, alimento, cantidad = 1) {
    const [nueva] = await api('/api/alumno/comidas', 'POST', [{ ...datosDe(alimento), fecha, momento, cantidad }])
    enDia(l => [...l, nueva]); setHoja(null); cargarRecientes()
    avisar(`${nueva.nombre}: agregado a ${nombreMomento(momento)}.`, deshacer(() => quitar([nueva.id])))
  }
  async function cambiarCantidad(c, cantidad) {
    const nueva = await api('/api/alumno/comidas', 'PATCH', { id: c.id, cantidad })
    enDia(l => l.map(x => x.id === c.id ? nueva : x)); setHoja(null)
  }
  async function borrar(c) {
    await quitar([c.id]); setHoja(null)
    avisar(`${c.nombre}: quitado.`, deshacer(async () => {
      const [otra] = await api('/api/alumno/comidas', 'POST', [{ ...datosDe(c), fecha: c.fecha, momento: c.momento, cantidad: +c.cantidad }])
      enDia(l => [...l, otra])
    }))
  }
  async function repetir() {
    setRepitiendo(true)
    try {
      const nuevas = await api('/api/alumno/comidas', 'POST', anteriores.map(c => ({ ...datosDe(c), fecha, momento: c.momento, cantidad: +c.cantidad })))
      enDia(l => [...l, ...nuevas])
      avisar(`${plural(nuevas.length, 'alimento agregado', 'alimentos agregados')}.`, deshacer(() => quitar(nuevas.map(n => n.id))))
    } catch (e) { avisar(e.message) }
    setRepitiendo(false)
  }

  const total = sumar(comidas || []), meta = dieta?.meta_kcal, tope = Math.max(meta || 0, total.kcal, 1)
  const porMomento = k => (comidas || []).filter(c => c.momento === k)
  const mover = n => { const f = iso(masDias(deIso(fecha), n)); if (f <= hoy) setFecha(f) }

  return (
    <>
      <Cabecera titulo={<>Mi <b>comida</b></>} accion={
        <div style={{ display: 'flex', alignItems: 'center', marginRight: -10 }}>
          <BotonIcono icono="left" nombre="Día anterior" onClick={() => mover(-1)} />
          <b style={{ minWidth: 58, textAlign: 'center' }} aria-live="polite">{fecha === hoy ? 'Hoy' : fecha === ayer ? 'Ayer' : fechaCorta(fecha)}</b>
          <BotonIcono icono="right" nombre="Día siguiente" disabled={fecha === hoy} style={fecha === hoy ? { opacity: .35 } : undefined} onClick={() => mover(1)} />
        </div>}>
        <div className="kc" style={{ marginTop: 14 }}>{mil(total.kcal)}<small> kcal</small></div>
        {meta && <div className="via" role="img" aria-label={`${mil(total.kcal)} de ${mil(meta)} calorías`}>
          {MOMENTOS.map(([k]) => [k, sumar(porMomento(k)).kcal]).filter(x => x[1]).map(([k, n]) => <i key={k} style={{ width: `${n / tope * 100}%` }} />)}
        </div>}
        <p style={meta ? undefined : { marginTop: 8 }}>{textoMeta(total.kcal, meta)}</p>
        <div className="mac" style={{ marginTop: 16 }}>
          {MACROS.map(([t, k]) => (
            <div key={k}>{t}<b>{mil(total[k])}{dieta?.[k] ? ` de ${dieta[k]}` : ''} g</b>
              {dieta?.[k] > 0 && <u><i style={{ width: `${Math.min(100, total[k] / dieta[k] * 100)}%` }} /></u>}</div>
          ))}
        </div>
      </Cabecera>
      <div className="cuerpo p" style={{ paddingTop: 16 }}>
        {error && <p className="err" role="alert">{error}</p>}
        <button type="button" className="caja" style={{ display: 'flex', width: '100%', gap: 12, alignItems: 'center' }} onClick={() => setHoja({ tipo: 'dieta' })}>
          <span style={{ flex: 1 }}>
            {dieta?.nombre || dieta?.indicaciones || meta
              ? <><span className="g">La dieta que sigo</span><b style={{ display: 'block', fontSize: 17 }}>{dieta.nombre || 'Mi dieta'}</b><span className="g" style={{ whiteSpace: 'pre-line' }}>{dieta.indicaciones}</span>
                  <span className="g" style={{ display: 'block' }}>Actualizada el {fechaCorta(iso(new Date(dieta.updated_at)))}</span></>
              : <><b style={{ display: 'block', fontSize: 17 }}>Anota la dieta que sigues</b><span className="g">O pídele a tu coach que te la deje lista</span></>}
          </span>
          <Icono n="edit" s={20} />
        </button>
        {!comidas ? !error && <Cargando /> : <>
          {comidas.length === 0 && anteriores.length > 0 && (
            <div style={{ marginTop: 12 }}><Boton tipo="sec_" ancho disabled={repitiendo} onClick={repetir}><Icono n="copy" s={20} />Repetir lo del día anterior</Boton></div>
          )}
          <div style={{ marginTop: 8 }}>
            {MOMENTOS.map(([k, titulo]) => {
              const lista = porMomento(k)
              return (
                <section className="com" key={k}>
                  <h2 className="h3"><span>{titulo}{lista.length > 0 && <span className="g" style={{ fontWeight: 400 }}> {mil(sumar(lista).kcal)} kcal</span>}</span>
                    <button type="button" className="mas" aria-label={`Agregar a ${titulo.toLowerCase()}`} onClick={() => setHoja({ tipo: 'agregar', momento: k })}><Icono n="plus" /></button></h2>
                  {lista.map(c => (
                    <button type="button" className="it" key={c.id} onClick={() => setHoja({ tipo: 'cantidad', momento: k, alimento: c, guardada: true })}>
                      <span>{c.nombre} {(c.porcion || +c.cantidad !== 1) && <em>{+c.cantidad !== 1 && `${dec(c.cantidad)} × `}{c.porcion || 'porción'}</em>}</span>
                      <b style={{ fontWeight: 600 }}>{mil(c.kcal * c.cantidad)}</b>
                    </button>
                  ))}
                </section>
              )
            })}
          </div>
          <p className="g" style={{ marginTop: 12 }}>Las calorías son aproximadas por porción. Para una meta a tu medida, consulta a una nutricionista. Tu coach y la administración pueden ver lo que anotas aquí y ayudarte con tu dieta.</p>
        </>}
      </div>

      {hoja?.tipo === 'agregar' && <Agregar momento={hoja.momento} recientes={recientes} onCerrar={() => setHoja(null)}
        onAgregar={a => agregar(hoja.momento, a)} onElegir={a => setHoja({ tipo: 'cantidad', momento: hoja.momento, alimento: a })}
        onMano={nombre => setHoja({ tipo: 'mano', momento: hoja.momento, nombre })} />}
      {hoja?.tipo === 'cantidad' && <Cantidad {...hoja} onCerrar={() => setHoja(null)} onAgregar={n => agregar(hoja.momento, hoja.alimento, n)}
        onGuardar={n => cambiarCantidad(hoja.alimento, n)} onQuitar={() => borrar(hoja.alimento)} />}
      {hoja?.tipo === 'mano' && <AMano {...hoja} onCerrar={() => setHoja(null)} onAgregar={a => agregar(hoja.momento, a)} />}
      {hoja?.tipo === 'dieta' && <HojaDieta dieta={dieta} onCerrar={() => setHoja(null)} onGuardada={d => { setDieta(d); setHoja(null); avisar('Dieta guardada.') }} />}
    </>
  )
}

const datosDe = a => ({ nombre: a.nombre, porcion: a.porcion || null, kcal: +a.kcal, proteina_g: +a.proteina_g, carbos_g: +a.carbos_g, grasas_g: +a.grasas_g })

function Agregar({ momento, recientes, onCerrar, onAgregar, onElegir, onMano }) {
  const [q, setQ] = useState('')
  const { ocupado, error, guardar } = useGuardado()
  const buscado = normalizar(q.trim()), nombres = new Set(recientes.map(a => a.nombre))
  const todos = [...recientes, ...ALIMENTOS.filter(a => !nombres.has(a.nombre))]
  const lista = buscado ? todos.filter(a => normalizar(a.nombre).includes(buscado)) : recientes.length >= 5 ? recientes : todos.slice(0, 20)
  return (
    <Hoja titulo={`Agregar a ${nombreMomento(momento)}`} onCerrar={onCerrar} error={error}
      pie={<Boton tipo="sec_" ancho onClick={() => onMano(q.trim())}><Icono n="edit" s={20} />Anotar otro alimento a mano</Boton>}>
      <Buscador valor={q} onCambio={setQ} texto="Buscar alimento" />
      <div style={{ minHeight: 330 }}>
        <p className="g" style={{ margin: '14px 0 0', fontWeight: 600 }}>{buscado ? plural(lista.length, 'resultado') : recientes.length >= 5 ? 'Lo que más usas' : 'Alimentos comunes'}</p>
        {lista.map(a => (
          <div className="row" key={a.nombre}>
            <button type="button" style={{ display: 'flex', flex: 1, minHeight: 48, alignItems: 'center' }} onClick={() => onElegir(a)}>
              <span className="m"><b>{a.nombre}</b><span>{a.porcion ? `${a.porcion}, ` : ''}{mil(a.kcal)} kcal</span></span>
            </button>
            <button type="button" className="mas" style={{ background: 'var(--sup)', color: 'var(--marcat)' }} disabled={ocupado}
              aria-label={`Agregar ${a.nombre}`} onClick={() => guardar(() => onAgregar(a))}><Icono n="plus" /></button>
          </div>
        ))}
        {lista.length === 0 && <p style={{ padding: '12px 0' }}>No está en la lista. Puedes anotarlo a mano.</p>}
      </div>
    </Hoja>
  )
}

function Cantidad({ momento, alimento: a, guardada, onCerrar, onAgregar, onGuardar, onQuitar }) {
  const [n, setN] = useState(guardada ? +a.cantidad : 1)
  const { ocupado, error, guardar } = useGuardado()
  return (
    <Hoja titulo={a.nombre} onCerrar={onCerrar} error={error} pie={guardada
      ? <div className="dos"><Boton tipo="pel" disabled={ocupado} onClick={() => guardar(onQuitar)}>Quitar</Boton><Boton disabled={ocupado} onClick={() => guardar(() => onGuardar(n))}>Guardar</Boton></div>
      : <Boton ancho disabled={ocupado} onClick={() => guardar(() => onAgregar(n))}>Agregar a {nombreMomento(momento)}</Boton>}>
      <p className="g" style={{ textAlign: 'center' }}>{a.porcion ? `Porción: ${a.porcion}` : 'Porciones'}</p>
      <div className="cant">
        <button type="button" aria-label="Menos" disabled={n <= .5} onClick={() => setN(Math.max(.5, n - .5))}><Icono n="minus" /></button>
        <b aria-live="polite">{dec(n)}</b>
        <button type="button" aria-label="Más" disabled={n >= 50} onClick={() => setN(n + .5)}><Icono n="plus" /></button>
      </div>
      <div className="caja" style={{ textAlign: 'center' }}>
        <b style={{ fontSize: 24 }}>{mil(a.kcal * n)} kcal</b>
        <p className="g">{mil(a.proteina_g * n)} g proteína, {mil(a.carbos_g * n)} g carbohidratos, {mil(a.grasas_g * n)} g grasas</p>
      </div>
    </Hoja>
  )
}

function AMano({ momento, nombre, onCerrar, onAgregar }) {
  const { f, campo, gramos, gramosOk } = useCampos({ nombre, kcal: '', proteina_g: '', carbos_g: '', grasas_g: '' })
  const { ocupado, error, setError, guardar } = useGuardado()
  function listo() {
    const kcal = aNumero(f.kcal.replace(/\./g, '')) // 1.200 = mil doscientas
    if (!f.nombre.trim()) { setError('Escribe qué comiste.'); return }
    if (!(kcal <= 5000)) { setError('Escribe las calorías en números, por ejemplo 350.'); return }
    if (!gramosOk()) { setError('Los gramos van en números.'); return }
    guardar(() => onAgregar({ nombre: f.nombre.trim(), porcion: null, kcal, proteina_g: aNumero(f.proteina_g) || 0, carbos_g: aNumero(f.carbos_g) || 0, grasas_g: aNumero(f.grasas_g) || 0 }))
  }
  return (
    <Hoja titulo="Anotar a mano" onCerrar={onCerrar} error={error} pie={<Boton ancho disabled={ocupado} onClick={listo}>Agregar a {nombreMomento(momento)}</Boton>}>
      {campo('nombre', '¿Qué comiste?', { placeholder: 'Ej: empanada de queso', maxLength: 120 })}
      {campo('kcal', 'Calorías', { inputMode: 'numeric', placeholder: 'Ej: 350', maxLength: 5 })}
      {gramos}
      <p className="g">Con el nombre y las calorías basta. Lo demás es opcional.</p>
    </Hoja>
  )
}
