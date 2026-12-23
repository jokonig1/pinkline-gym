'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { resolverEjercicio } from '@/app/dashboard/_components/ejerciciosCatalogo'
import { Boton, BotonIcono, Cabecera, Campo, Cargando, Chip, Fila, Hoja, Icono, Vacio } from '@/app/dashboard/_components/movil/ui'
import CampoEjercicio from '@/app/dashboard/_components/movil/CampoEjercicio'
import { api, plural } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'

const SIN = 'sin'

// Cada persona del equipo gestiona sus propias plantillas (la administración también hace clases).
export default function Rutinas() {
  const router = useRouter()
  const { perfil, base, esCoach, avisar } = usePanel()
  const [rutinas,    setRutinas]    = useState(null)
  const [categorias, setCategorias] = useState([])
  const [filtro,     setFiltro]     = useState('')
  const [hoja,       setHoja]       = useState(null) // { t: 'rutina', r } | { t: 'categorias' }
  const [error,      setError]      = useState('')

  const cargar = useCallback(async () => {
    try {
      const [r, c] = await Promise.all([
        api(`/api/rutinas-predefinidas?coach_id=${perfil.id}`), api(`/api/rutinas-categorias?coach_id=${perfil.id}`),
      ])
      setRutinas(r); setCategorias(c); setError('')
    } catch (e) { setError(e.message) }
  }, [perfil.id])
  useEffect(() => { cargar() }, [cargar])

  const lista = (rutinas || []).filter(r => !filtro || (filtro === SIN ? !r.categoria_ids.length : r.categoria_ids.includes(filtro)))
  return (
    <>
      <Cabecera titulo={<b>Rutinas</b>} volver={esCoach ? undefined : () => router.push(`${base}/mas`)}
        accion={<BotonIcono icono="plus" nombre="Nueva rutina" className="r" onClick={() => setHoja({ t: 'rutina' })} />} />
      <div className="cuerpo p" style={{ paddingTop: 14 }}>
        <div className="x">
          <Chip activo={!filtro} onClick={() => setFiltro('')}>Todas</Chip>
          {categorias.map(c => <Chip key={c.id} activo={filtro === c.id} onClick={() => setFiltro(c.id)}>{c.nombre}</Chip>)}
          {categorias.length > 0 && rutinas?.some(r => !r.categoria_ids.length) && <Chip activo={filtro === SIN} onClick={() => setFiltro(SIN)}>Sin categoría</Chip>}
          <Chip onClick={() => setHoja({ t: 'categorias' })}><Icono n="edit" s={18} />Categorías</Chip>
        </div>
        {error && <p className="err" role="alert" style={{ marginTop: 14 }}>{error}</p>}
        {!rutinas ? !error && <Cargando /> : lista.length === 0
          ? <Vacio titulo="Sin rutinas aquí"><p>Crea una con el botón +.</p></Vacio>
          : lista.map(r => <Fila key={r.id} titulo={r.nombre} detalle={(r.ejercicios || []).map(e => e.nombre).join(', ')} onClick={() => setHoja({ t: 'rutina', r })} />)}
      </div>
      {hoja?.t === 'rutina' && (
        <HojaRutina rutina={hoja.r} categorias={categorias} coachId={perfil.id} orden={rutinas?.length || 0}
          inicial={filtro && filtro !== SIN ? [filtro] : []} onCerrar={() => setHoja(null)} onListo={t => { setHoja(null); cargar(); avisar(t) }} />
      )}
      {hoja?.t === 'categorias' && (
        <HojaCategorias categorias={categorias} rutinas={rutinas || []} coachId={perfil.id} onCerrar={() => setHoja(null)}
          onCambio={cargar} onBorrada={id => { if (filtro === id) setFiltro('') }} />
      )}
    </>
  )
}

function HojaRutina({ rutina, categorias, coachId, orden, inicial, onCerrar, onListo }) {
  const [nombre,     setNombre]     = useState(rutina?.nombre || '')
  const [cats,       setCats]       = useState(rutina?.categoria_ids || inicial)
  const [ejercicios, setEjercicios] = useState(rutina?.ejercicios?.length ? rutina.ejercicios.map(e => e.nombre) : ['', '', ''])
  const [borrar,     setBorrar]     = useState(false)
  const [ocupado,    setOcupado]    = useState(false)
  const [error,      setError]      = useState('')

  async function hacer(fn, texto) {
    setOcupado(true); setError('')
    try { await fn(); onListo(texto) } catch (e) { setError(e.message); setOcupado(false) }
  }

  function guardar() {
    const nombres = ejercicios.map(e => e.trim()).filter(Boolean)
    if (!nombre.trim() || !nombres.length) { setError('Pon un nombre y al menos un ejercicio.'); return }
    hacer(async () => {
      const lista = await Promise.all(nombres.map(async (n, i) => ({ nombre: (await resolverEjercicio(n))?.nombre || n, orden: i })))
      const datos = { nombre: nombre.trim(), categoria_ids: cats, ejercicios: lista }
      await (rutina ? api(`/api/rutinas-predefinidas/${rutina.id}`, 'PUT', datos)
        : api('/api/rutinas-predefinidas', 'POST', { ...datos, coach_id: coachId, orden }))
    }, 'Rutina guardada.')
  }

  return (
    <Hoja titulo={rutina ? 'Editar rutina' : 'Nueva rutina'} onCerrar={onCerrar} error={error}
      pie={borrar ? <>
        <p style={{ marginBottom: 12 }}>¿Eliminar esta rutina? Las sesiones ya anotadas siguen igual.</p>
        <div className="dos">
          <Boton tipo="sec_" onClick={() => setBorrar(false)}>No, dejarla</Boton>
          <Boton tipo="pel" disabled={ocupado} onClick={() => hacer(() => api(`/api/rutinas-predefinidas/${rutina.id}`, 'DELETE'), 'Rutina eliminada.')}>Sí, eliminar</Boton>
        </div>
      </> : <div className={rutina ? 'dos' : undefined}>
        {rutina && <Boton tipo="pel" onClick={() => setBorrar(true)}>Eliminar</Boton>}
        <Boton ancho disabled={ocupado} onClick={guardar}>{ocupado ? 'Guardando…' : 'Guardar'}</Boton>
      </div>}>
      <Campo titulo="Nombre" placeholder="Ej: Espalda y bíceps" value={nombre} maxLength={200} onChange={e => setNombre(e.target.value)} />
      {categorias.length > 0 && (
        <fieldset><legend>Categorías</legend>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {categorias.map(c => (
              <Chip key={c.id} activo={cats.includes(c.id)} onClick={() => setCats(l => l.includes(c.id) ? l.filter(x => x !== c.id) : [...l, c.id])}>{c.nombre}</Chip>
            ))}
          </div>
        </fieldset>
      )}
      <h3 className="h3">Ejercicios</h3>
      {ejercicios.map((e, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 44px', gap: 6, marginBottom: 8 }}>
          <CampoEjercicio valor={e} etiqueta={`Ejercicio ${i + 1}`} onCambio={v => setEjercicios(l => l.map((x, k) => k === i ? v : x))} />
          <BotonIcono icono="x" nombre={`Quitar ejercicio ${i + 1}`} onClick={() => setEjercicios(l => l.filter((_, k) => k !== i))} />
        </div>
      ))}
      <button type="button" className="lk" style={{ margin: 0 }} onClick={() => setEjercicios(l => [...l, ''])}><Icono n="plus" s={18} />Agregar ejercicio</button>
    </Hoja>
  )
}

function HojaCategorias({ categorias, rutinas, coachId, onCerrar, onCambio, onBorrada }) {
  const [actual,  setActual]  = useState(null) // { id?, nombre, rutinas: [ids] }
  const [borrar,  setBorrar]  = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error,   setError]   = useState('')
  const deCategoria = id => rutinas.filter(r => r.categoria_ids.includes(id)).map(r => r.id)
  const abrir = a => { setError(''); setBorrar(false); setActual(a) }

  async function hacer(fn) {
    setOcupado(true); setError('')
    try { await fn(); await onCambio(); setActual(null); setBorrar(false) } catch (e) { setError(e.message) }
    setOcupado(false)
  }

  function guardar() {
    const nombre = actual.nombre.trim()
    if (!nombre) { setError('Escribe un nombre.'); return }
    hacer(async () => {
      let { id } = actual
      if (id) await api(`/api/rutinas-categorias/${id}`, 'PUT', { nombre })
      else id = (await api('/api/rutinas-categorias', 'POST', { coach_id: coachId, nombre })).id
      // El PUT reemplaza todas las categorías de la rutina: se manda el conjunto completo.
      const cambian = rutinas.filter(r => r.categoria_ids.includes(id) !== actual.rutinas.includes(r.id))
      await Promise.all(cambian.map(r => api(`/api/rutinas-predefinidas/${r.id}`, 'PUT', {
        categoria_ids: actual.rutinas.includes(r.id) ? [...r.categoria_ids, id] : r.categoria_ids.filter(x => x !== id),
      })))
    })
  }

  if (!actual) return (
    <Hoja titulo="Categorías" onCerrar={onCerrar} error={error}
      pie={<Boton ancho onClick={() => abrir({ nombre: '', rutinas: [] })}><Icono n="plus" s={20} />Nueva categoría</Boton>}>
      {categorias.length === 0 && <p className="g">Sirven para ordenar tus rutinas, por ejemplo Piernas o Espalda.</p>}
      {categorias.map(c => (
        <Fila key={c.id} titulo={c.nombre} detalle={plural(deCategoria(c.id).length, 'rutina')}
          onClick={() => abrir({ id: c.id, nombre: c.nombre, rutinas: deCategoria(c.id) })} />
      ))}
    </Hoja>
  )

  return (
    <Hoja key={actual.id || 'nueva'} titulo={actual.id ? 'Editar categoría' : 'Nueva categoría'} onCerrar={() => abrir(null)} error={error}
      pie={borrar ? <>
        <p style={{ marginBottom: 12 }}>¿Eliminar esta categoría? Sus rutinas no se pierden.</p>
        <div className="dos">
          <Boton tipo="sec_" onClick={() => setBorrar(false)}>No, dejarla</Boton>
          <Boton tipo="pel" disabled={ocupado} onClick={() => hacer(async () => { await api(`/api/rutinas-categorias/${actual.id}`, 'DELETE'); onBorrada(actual.id) })}>Sí, eliminar</Boton>
        </div>
      </> : <div className={actual.id ? 'dos' : undefined}>
        {actual.id && <Boton tipo="pel" onClick={() => setBorrar(true)}>Eliminar</Boton>}
        <Boton ancho disabled={ocupado} onClick={guardar}>{ocupado ? 'Guardando…' : 'Guardar'}</Boton>
      </div>}>
      <Campo titulo="Nombre" placeholder="Ej: Movilidad" maxLength={50} value={actual.nombre} onChange={e => setActual(a => ({ ...a, nombre: e.target.value }))} />
      {rutinas.length > 0 && <h3 className="h3">Sus rutinas</h3>}
      {rutinas.map(r => {
        const on = actual.rutinas.includes(r.id)
        return (
          <button key={r.id} type="button" role="checkbox" aria-checked={on} className="row" style={{ minHeight: 52 }}
            onClick={() => setActual(a => ({ ...a, rutinas: on ? a.rutinas.filter(x => x !== r.id) : [...a.rutinas, r.id] }))}>
            <span className={`num ${on ? 'd' : ''}`}>{on && <Icono n="check" s={18} />}</span><span className="m"><b>{r.nombre}</b></span>
          </button>
        )
      })}
    </Hoja>
  )
}
