'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { HORAS } from '@/lib/constants'
import { Avatar, Boton, Buscador, Campo, Fila, Hoja, Segmentos, Selector } from './ui'
import { diaDe, esPersonalizado, fechaCorta, normalizar, ok } from './util'
import { usePanel } from './PanelMovil'

/** Clase de una sola vez, para una alumna o para una invitada sin ficha. */
export default function HojaExtra({ coaches, fecha, cupo, ocupados, onCerrar, onGuardada }) {
  const { perfil, esCoach, avisar } = usePanel()
  const [alumnas,   setAlumnas]   = useState(null)
  const [busqueda,  setBusqueda]  = useState('')
  const [alumna,    setAlumna]    = useState(null)
  const [form,      setForm]      = useState({ para: 'alumna', nombre: '', telefono: '', coach_id: perfil.id, fecha, hora: '18:00', tipo: 'semipersonalizado' })
  const [forzar,    setForzar]    = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error,     setError]     = useState('')
  const poner = c => { setForzar(false); setError(''); setForm(f => ({ ...f, ...c })) }

  useEffect(() => {
    let mias = createClient().from('alumnos').select('id, nombre, plan, tipo_clase, coach_id').eq('activo', true)
    if (esCoach) mias = mias.eq('coach_id', perfil.id)
    mias.order('nombre').then(ok).then(setAlumnas).catch(e => setError(e.message))
  }, [esCoach, perfil.id])

  function elegir(a) {
    setAlumna(a)
    poner({ coach_id: a.coach_id || '', tipo: esPersonalizado(a) ? 'personalizado' : 'semipersonalizado' })
  }

  async function guardar() {
    const esAlumna = form.para === 'alumna'
    if (esAlumna && !alumna) { setError('Elige a la alumna.'); return }
    if (!esAlumna && !form.nombre.trim()) { setError('Escribe el nombre de la invitada.'); return }
    const dia = form.fecha && diaDe(form.fecha)
    if (!dia) { setError('Elige una fecha de lunes a sábado.'); return }
    const n = ocupados(form.fecha, form.hora)
    if (n >= cupo && !forzar) { setForzar(true); setError(`A las ${form.hora} ya hay ${n} alumnas. Si quieres, agrégala igual.`); return }

    setGuardando(true); setError('')
    try {
      ok(await createClient().from('alumno_horarios').insert([{
        coach_id: form.coach_id || null, dia, hora: form.hora, tipo: form.tipo, activo: true, fecha: form.fecha,
        ...(esAlumna ? { alumno_id: alumna.id } : { alumno_id: null, invitado_nombre: form.nombre.trim(), invitado_telefono: form.telefono.trim() || null }),
      }]))
      onCerrar(); await onGuardada(form.fecha); avisar(`Clase extra agregada el ${fechaCorta(form.fecha)}.`)
    } catch (e) { setError(e.message); setGuardando(false) }
  }

  const resultados = (alumnas || []).filter(a => normalizar(a.nombre).includes(normalizar(busqueda)))
  return (
    <Hoja titulo="Clase extra" onCerrar={onCerrar} error={error}
      pie={<Boton ancho disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : forzar ? 'Agregar igual' : 'Agregar clase'}</Boton>}>
      <Segmentos titulo="¿Para quién?" valor={form.para} onCambio={para => poner({ para })} opciones={[['alumna', 'Alumna'], ['invitada', 'Invitada']]} />
      {form.para === 'alumna' ? alumna ? (
        <div className="row" style={{ marginBottom: 14 }}>
          <Avatar nombre={alumna.nombre} /><span className="m"><b>{alumna.nombre}</b></span>
          <button type="button" className="lk" style={{ margin: 0 }} onClick={() => setAlumna(null)}>Cambiar</button>
        </div>
      ) : (
        <div style={{ marginBottom: 14 }}>
          <Buscador valor={busqueda} onCambio={setBusqueda} texto="Buscar alumna" />
          {resultados.slice(0, 5).map(a => <Fila key={a.id} avatar={<Avatar nombre={a.nombre} />} titulo={a.nombre} flecha={false} onClick={() => elegir(a)} />)}
          {resultados.length > 5 && <p className="g">Y {resultados.length - 5} más. Escribe para encontrarla.</p>}
          {alumnas && !resultados.length && <p className="g" style={{ padding: '12px 0' }}>Sin resultados.</p>}
        </div>
      ) : <>
        <Campo titulo="Nombre completo" value={form.nombre} autoComplete="off" onChange={e => poner({ nombre: e.target.value })} />
        <Campo titulo="Teléfono (opcional)" type="tel" maxLength={30} value={form.telefono} autoComplete="off" onChange={e => poner({ telefono: e.target.value })} />
      </>}
      {!esCoach && <Selector titulo="Coach" value={form.coach_id} onChange={e => poner({ coach_id: e.target.value })}
        opciones={[['', 'Sin asignar'], ...coaches.map(c => [c.id, c.nombre])]} />}
      <div className="dos">
        <Campo titulo="Fecha" type="date" value={form.fecha} onChange={e => poner({ fecha: e.target.value })} />
        <Selector titulo="Hora" value={form.hora} onChange={e => poner({ hora: e.target.value })} opciones={HORAS.map(h => [h, h])} />
      </div>
      <Segmentos titulo="Tipo" valor={form.tipo} onCambio={tipo => poner({ tipo })} opciones={[['semipersonalizado', 'Semi'], ['personalizado', 'Personalizado']]} />
    </Hoja>
  )
}
