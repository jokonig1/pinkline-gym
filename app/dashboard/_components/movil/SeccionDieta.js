'use client'
import { useEffect, useState } from 'react'
import { MOMENTOS } from '@/lib/alimentos'
import HojaDieta from '../alumna/HojaDieta'
import { MACROS, sumar } from '../alumna/comidas'
import { BarraDato, Boton, BotonIcono, Hoja, Icono } from './ui'
import { api, dec, deIso, fechaCorta, hoyIso, iso, masDias, mil, primerNombre } from './util'

/** En la ficha: la dieta de la alumna y lo que anota que come. `soloVer`: coach que la cubre por unos días. */
export default function SeccionDieta({ alumnoId, nombre, soloVer = false }) {
  const [dieta, setDieta] = useState(undefined)
  const [hoja,  setHoja]  = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    api(`/api/alumno/dieta?alumno_id=${alumnoId}`).then(d => vigente && setDieta(d)).catch(e => vigente && setError(e.message))
    return () => { vigente = false }
  }, [alumnoId])

  const editable = !soloVer && dieta !== undefined
  const gramos = dieta ? MACROS.filter(([, k]) => dieta[k] != null).map(([t, k]) => `${t} ${dieta[k]} g`).join(', ') : ''
  return (
    <section className="sec">
      <h2 className="h3">Dieta{editable && dieta && <button type="button" className="lk" onClick={() => setHoja('dieta')}>Editar</button>}</h2>
      {error && <p className="err" role="alert">{error}</p>}
      {dieta && (
        <div style={{ marginBottom: 14 }}>
          <b style={{ fontSize: 17 }}>{dieta.nombre || 'Sin nombre'}</b>
          {dieta.meta_kcal && <p>Meta de {mil(dieta.meta_kcal)} calorías al día</p>}
          {gramos && <p className="g">{gramos}</p>}
          {dieta.indicaciones && <p style={{ whiteSpace: 'pre-line', marginTop: 6 }}>{dieta.indicaciones}</p>}
          <p className="g" style={{ marginTop: 6 }}>Actualizada el {fechaCorta(iso(new Date(dieta.updated_at)))}</p>
        </div>
      )}
      {dieta === null && <p className="g" style={{ marginBottom: 12 }}>Todavía no tiene una dieta anotada.</p>}
      <div style={{ display: 'grid', gap: 10 }}>
        {editable && !dieta && <Boton ancho onClick={() => setHoja('dieta')}><Icono n="plus" s={20} />Dejarle una dieta</Boton>}
        <Boton tipo="sec_" ancho onClick={() => setHoja('comidas')}><Icono n="food" s={20} />Ver lo que come</Boton>
      </div>
      {hoja === 'dieta' && <HojaDieta dieta={dieta} alumnoId={alumnoId} titulo={`Dieta de ${primerNombre(nombre)}`}
        onCerrar={() => setHoja(null)} onGuardada={d => { setDieta(d); setHoja(null) }} />}
      {hoja === 'comidas' && <ComidasDelDia alumnoId={alumnoId} nombre={nombre} dieta={dieta} onCerrar={() => setHoja(null)} />}
    </section>
  )
}

function ComidasDelDia({ alumnoId, nombre, dieta, onCerrar }) {
  const hoy = hoyIso(), ayer = iso(masDias(deIso(hoy), -1))
  const [fecha, setFecha] = useState(hoy)
  const [dia,   setDia]   = useState(null) // { fecha, comidas }: lo cargado puede ser de otro día
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    api(`/api/alumno/comidas?alumno_id=${alumnoId}&fecha=${fecha}`)
      .then(comidas => { if (vigente) { setDia({ fecha, comidas }); setError('') } }).catch(e => vigente && setError(e.message))
    return () => { vigente = false }
  }, [alumnoId, fecha])

  const comidas = dia?.fecha === fecha ? dia.comidas : null
  const total = comidas && sumar(comidas), meta = dieta?.meta_kcal
  const mover = n => setFecha(iso(masDias(deIso(fecha), n)))
  return (
    <Hoja titulo={`Comidas de ${primerNombre(nombre)}`} onCerrar={onCerrar} error={error}>
      <div style={{ display: 'flex', alignItems: 'center', margin: '0 -10px 8px' }}>
        <BotonIcono icono="left" nombre="Día anterior" onClick={() => mover(-1)} />
        <b style={{ flex: 1, textAlign: 'center' }} aria-live="polite">{fecha === hoy ? 'Hoy' : fecha === ayer ? 'Ayer' : fechaCorta(fecha)}</b>
        <BotonIcono icono="right" nombre="Día siguiente" disabled={fecha === hoy} style={fecha === hoy ? { opacity: .35 } : undefined} onClick={() => mover(1)} />
      </div>
      <div style={{ minHeight: 300 }}>
        {!comidas ? !error && <p className="g" role="status">Cargando…</p> : !comidas.length ? <p className="g">No anotó comidas este día.</p> : <>
          <BarraDato titulo="Calorías" valor={`${mil(total.kcal)}${meta ? ` de ${mil(meta)}` : ''}`} pct={meta ? total.kcal / meta * 100 : 100} />
          <p className="g">{MACROS.map(([t, k]) => `${t} ${mil(total[k])}${dieta?.[k] ? ` de ${dieta[k]}` : ''} g`).join(', ')}</p>
          {MOMENTOS.map(([k, titulo]) => {
            const lista = comidas.filter(c => c.momento === k)
            return lista.length > 0 && (
              <section className="com" key={k}>
                <h3 className="h3"><span>{titulo}</span><span className="g" style={{ fontWeight: 400 }}>{mil(sumar(lista).kcal)} kcal</span></h3>
                {lista.map(c => (
                  <div className="it" key={c.id}>
                    <span>{c.nombre} {(c.porcion || +c.cantidad !== 1) && <em>{+c.cantidad !== 1 && `${dec(c.cantidad)} × `}{c.porcion || 'porción'}</em>}</span>
                    <b style={{ fontWeight: 600 }}>{mil(c.kcal * c.cantidad)}</b>
                  </div>
                ))}
              </section>
            )
          })}
        </>}
      </div>
    </Hoja>
  )
}
