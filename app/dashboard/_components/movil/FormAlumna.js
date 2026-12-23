'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { DIAS, DIAS_LABEL_LARGO, DIAS_POR_PLAN, HORAS } from '@/lib/constants'
import { Boton, BotonIcono, Campo, Hoja, Icono, Segmentos, Selector } from './ui'
import { api, esPersonalizado, ok } from './util'
import { usePanel } from './PanelMovil'
import EnviarAcceso from './EnviarAcceso'

const CUPO = 16
const TEXTOS = ['nombre', 'rut', 'telefono', 'email', 'direccion', 'contacto_emergencia', 'telefono_emergencia', 'objetivos', 'restricciones_medicas']
const NUEVA  = { tipo_clase: 'Semi Personalizado', plan: '3x/sem', coach_id: '', fecha_nacimiento: '' }
const tipoHorario = f => esPersonalizado(f) ? 'personalizado' : 'semipersonalizado'
const diasDePlan  = (plan, hora = '08:00') => (DIAS_POR_PLAN[plan] || []).map(dia => ({ dia, hora }))

/** Crear (sin `alumna`, solo la administración) o editar una alumna con su horario semanal. */
export default function FormAlumna({ alumna, horarios = [], coaches, onCerrar, onGuardada }) {
  const { avisar, refrescarAvisos, esCoach } = usePanel()
  const [form,  setForm]  = useState(() => {
    const base = alumna || NUEVA
    return {
      ...Object.fromEntries(TEXTOS.map(k => [k, base[k] || ''])),
      fecha_nacimiento: base.fecha_nacimiento || '', vencimiento_plan: base.vencimiento_plan || '', plan: base.plan || '', coach_id: base.coach_id || '',
      tipo_clase: esPersonalizado(base) ? 'Personalizado' : 'Semi Personalizado',
    }
  })
  const [dias,      setDias]      = useState(() => alumna
    ? horarios.map(h => ({ ...h, hora: h.hora?.slice(0, 5) }))
    : diasDePlan(NUEVA.plan))
  const [lleno,     setLleno]     = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error,     setError]     = useState('')
  const [cuenta,    setCuenta]    = useState(null)
  const poner = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const campo = (k, titulo, extra) => <Campo titulo={titulo} value={form[k]} onChange={e => poner(k, e.target.value)} {...extra} />

  // Cualquier cambio de horario vuelve a revisar los cupos.
  useEffect(() => { setLleno('') }, [dias])

  function cambiarPlan(plan) {
    poner('plan', plan)
    // Solo sugiere días si todavía no hay un horario guardado que pisar.
    if (!dias.some(d => d.id)) setDias(diasDePlan(plan, dias[0]?.hora))
  }

  function agregarDia() {
    const libre = DIAS.find(d => !dias.some(x => x.dia === d)) || 'lunes'
    setDias(l => [...l, { dia: libre, hora: l.at(-1)?.hora || '08:00' }])
  }
  const cambiarDia = (i, c) => setDias(l => l.map((d, k) => k === i ? { ...d, ...c } : d))

  async function bloquesLlenos(supabase) {
    const cambiados = dias.filter(d => {
      const antes = horarios.find(h => h.id === d.id)
      return !antes || antes.dia !== d.dia || antes.hora?.slice(0, 5) !== d.hora
    })
    const llenos = []
    // Desde el navegador, una coach solo lee sus clases: el cupo se cuenta con el calendario completo.
    const todas = esCoach && cambiados.length ? (await api('/api/horarios')).horarios : null
    for (const d of cambiados) {
      const filas = todas ? todas.filter(h => h.dia === d.dia && !h.fecha) : ok(await supabase.from('alumno_horarios').select('hora').eq('activo', true).eq('dia', d.dia).is('fecha', null))
      if (filas.filter(f => (f.hora || '').startsWith(d.hora)).length >= CUPO) llenos.push(`${DIAS_LABEL_LARGO[d.dia].toLowerCase()} ${d.hora}`)
    }
    return llenos
  }

  /** La coach guarda por el servidor, que revisa que la alumna sea suya. La coach asignada no se cambia desde acá. */
  async function guardarComoCoach(datos) {
    const tipo = tipoHorario(form), cambioTipo = tipoHorario(alumna) !== tipo
    const quedan = new Set(dias.map(d => d.id).filter(Boolean))
    const fila = await api('/api/alumno/actualizar', 'POST', { id: alumna.id, ...datos })
    try {
      await api('/api/alumno/horarios', 'POST', {
        alumno_id:  alumna.id,
        eliminar:   horarios.filter(h => !quedan.has(h.id)).map(h => h.id),
        nuevos:     dias.filter(d => !d.id).map(d => ({ dia: d.dia, hora: d.hora, tipo })),
        actualizar: dias.filter(d => d.id).map(d => ({ id: d.id, dia: d.dia, hora: d.hora, tipo: cambioTipo ? tipo : d.tipo })),
      })
    } catch { throw new Error('Los datos se guardaron, pero el horario no. Intenta de nuevo.') }
    refrescarAvisos(); onGuardada(fila); onCerrar(); avisar('Cambios guardados.')
  }

  async function guardar() {
    setError('')
    if (!form.nombre.trim()) { setError('Escribe el nombre de la alumna.'); return }
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) { setError('El correo no parece válido. Con él entra a su cuenta.'); return }
    if (new Set(dias.map(d => d.dia + d.hora)).size < dias.length) { setError('Hay dos clases el mismo día y a la misma hora.'); return }

    setGuardando(true)
    const supabase = createClient()
    try {
      if (!lleno) {
        const llenos = await bloquesLlenos(supabase)
        if (llenos.length) {
          setLleno(llenos.join(', ')); setGuardando(false)
          setError(`Ya hay ${CUPO} alumnas o más el ${llenos.join(' y el ')}. Si quieres, guárdala igual.`)
          return
        }
      }
      const datos = Object.fromEntries(TEXTOS.map(k => [k, form[k].trim() || null]))
      Object.assign(datos, {
        tipo_clase: form.tipo_clase, plan: form.plan, coach_id: form.coach_id || null, fecha_nacimiento: form.fecha_nacimiento || null,
      })
      if (alumna) datos.vencimiento_plan = form.vencimiento_plan || null
      if (esCoach) { await guardarComoCoach(datos); return }
      const tabla  = supabase.from('alumnos')
      const fila   = ok(await (alumna ? tabla.update(datos).eq('id', alumna.id) : tabla.insert([datos])).select('*, coach:coach_id(nombre)').single())
      const tipo   = tipoHorario(form)
      const cambioTipo = !alumna || tipoHorario(alumna) !== tipo
      const base   = { coach_id: datos.coach_id }
      const quedan = new Set(dias.map(d => d.id).filter(Boolean))
      const quitar = horarios.filter(h => !quedan.has(h.id)).map(h => h.id)
      const nuevos = dias.filter(d => !d.id)
      const horario = () => supabase.from('alumno_horarios')
      const respuestas = await Promise.all([
        ...(quitar.length ? [horario().update({ activo: false }).in('id', quitar)] : []),
        ...(nuevos.length ? [horario().insert(nuevos.map(d => ({ ...base, tipo, alumno_id: fila.id, dia: d.dia, hora: d.hora, activo: true })))] : []),
        ...dias.filter(d => d.id).map(d => horario().update({ ...base, dia: d.dia, hora: d.hora, tipo: cambioTipo ? tipo : d.tipo }).eq('id', d.id)),
      ])
      const fallo = respuestas.find(r => r.error)
      refrescarAvisos()

      if (!alumna) {
        // La ficha ya existe: desde aquí un error no debe permitir crearla dos veces.
        let resultado = { sinCorreo: true }
        if (datos.email) {
          try { resultado = await api('/api/admin/enlace-acceso', 'POST', { alumno_id: fila.id }) }
          catch (e) { resultado = { error: e.message } }
        }
        setCuenta({ ...resultado, fila, horarioFallo: !!fallo })
        return
      }
      if (fallo) throw new Error('Los datos se guardaron, pero el horario no. Intenta de nuevo.')
      onGuardada(fila); onCerrar(); avisar('Cambios guardados.')
    } catch (e) { setError(e.message); setGuardando(false) }
  }

  if (cuenta) {
    const listo = () => { onCerrar(); onGuardada(cuenta.fila) }
    return (
      <Hoja titulo={cuenta.token ? 'Alumna guardada' : 'Alumna guardada, sin acceso'} onCerrar={listo}
        error={cuenta.horarioFallo ? 'Su horario no se pudo guardar. Agrégalo desde su ficha.' : ''}
        pie={<Boton ancho onClick={listo}>Ver su ficha</Boton>}>
        {cuenta.token ? <EnviarAcceso alumna={cuenta.alumna} token={cuenta.token} /> : <p>{cuenta.sinCorreo ? 'No tiene correo, así que todavía no puede entrar a la app. Agrégalo y mándale su enlace desde la ficha.' : cuenta.error}</p>}
      </Hoja>
    )
  }

  const planes = Object.keys(DIAS_POR_PLAN)
  return (
    <Hoja titulo={alumna ? 'Editar alumna' : 'Nueva alumna'} onCerrar={onCerrar} error={error}
      pie={<Boton ancho disabled={guardando} onClick={guardar}>
        {guardando ? 'Guardando…' : lleno ? 'Guardar igual' : alumna ? 'Guardar cambios' : 'Guardar alumna'}
      </Boton>}>
      {campo('nombre', 'Nombre completo', { autoComplete: 'off', maxLength: 200 })}
      <div className="dos">
        {campo('rut', 'RUT', { autoComplete: 'off', maxLength: 20 })}
        {campo('telefono', 'Teléfono', { type: 'tel', autoComplete: 'off', maxLength: 30 })}
      </div>
      {campo('email', 'Correo', { type: 'email', autoCapitalize: 'none', autoComplete: 'off' })}
      <Segmentos titulo="Tipo de clase" valor={form.tipo_clase} onCambio={v => poner('tipo_clase', v)}
        opciones={[['Semi Personalizado', 'Semi'], ['Personalizado', 'Personalizado']]} />
      <Segmentos titulo={`Veces por semana${form.plan && !planes.includes(form.plan) ? ` (plan actual: ${form.plan})` : ''}`}
        valor={form.plan} onCambio={cambiarPlan} opciones={planes.map(p => [p, p[0]])} />
      {!esCoach && <Selector titulo="Coach" value={form.coach_id} onChange={e => poner('coach_id', e.target.value)}
        opciones={[['', 'Sin asignar'], ...coaches.filter(c => c.activo !== false || c.id === form.coach_id).map(c => [c.id, c.nombre])]} />}

      <h3 className="h3">Horario semanal
        <button type="button" className="lk" onClick={agregarDia}><Icono n="plus" s={18} />Día</button>
      </h3>
      {dias.length === 0 && <p className="g" style={{ marginBottom: 12 }}>Sin días. La alumna aparecerá en los avisos.</p>}
      {dias.map((d, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 44px', gap: 8, marginBottom: 8 }}>
          <select aria-label={`Día ${i + 1}`} value={d.dia} onChange={e => cambiarDia(i, { dia: e.target.value })}>
            {DIAS.map(x => <option key={x} value={x}>{DIAS_LABEL_LARGO[x]}</option>)}
          </select>
          <select aria-label={`Hora ${i + 1}`} value={d.hora} onChange={e => cambiarDia(i, { hora: e.target.value })}>
            {[...new Set([...HORAS, d.hora])].sort().map(h => <option key={h}>{h}</option>)}
          </select>
          <BotonIcono icono="x" nombre={`Quitar ${DIAS_LABEL_LARGO[d.dia]}`} onClick={() => setDias(l => l.filter((_, k) => k !== i))} />
        </div>
      ))}
      <div style={{ height: 10 }} />
      {campo('objetivos', 'Objetivos', { area: true, maxLength: 1000 })}
      {campo('restricciones_medicas', 'Restricciones médicas', { area: true, maxLength: 1000 })}
      <div className="dos">
        {campo('fecha_nacimiento', 'Nacimiento', { type: 'date' })}
        {campo('direccion', 'Dirección', { autoComplete: 'off' })}
        {campo('contacto_emergencia', 'Contacto de emergencia', { autoComplete: 'off' })}
        {campo('telefono_emergencia', 'Su teléfono', { type: 'tel', autoComplete: 'off', maxLength: 30 })}
        {alumna && campo('vencimiento_plan', 'Vencimiento del plan', { type: 'date' })}
      </div>
    </Hoja>
  )
}
