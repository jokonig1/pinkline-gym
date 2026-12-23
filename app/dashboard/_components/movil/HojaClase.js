'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { guardarExcepcion, deshacerExcepcion } from '@/lib/excepciones'
import { HORAS } from '@/lib/constants'
import { nombreSlot } from '../calendar/utils'
import { Boton, Campo, Fila, Hoja, Icono, Selector } from './ui'
import RegistroRutina from './RegistroRutina'
import { DIA_LARGO, api, deIso, diaDe, fechaCorta, hoyIso, iso, lunesDe, masDias, mayus, ok, primerNombre, tipoTexto } from './util'
import { usePanel } from './PanelMovil'

/** Guarda la asistencia de una clase. */
export const guardarAsistencia = (slot, fecha, asistio) => api('/api/asistencias', 'POST', {
  alumno_id: slot.alumno?.id || null, coach_id: slot.coach_id, alumno_horario_id: slot.id,
  fecha, hora: slot.hora?.slice(0, 5), asistio,
})

/**
 * Todo lo que se hace con una clase: asistencia, rutina, mover, cancelar.
 * `slot` es el horario; `fecha` el día en que ocurre y `slot.fechaStr` el día
 * original (distinto si la clase está reagendada, en cuyo caso trae `excepcion`).
 */
export default function HojaClase({ slot, fecha, onCerrar, onCambio, onAsistencia }) {
  const router = useRouter()
  const { avisar, perfil, base, esCoach } = usePanel()
  const [vista,     setVista]     = useState('clase')
  const [asistio,   setAsistio]   = useState(slot.asistio)
  const [semana,    setSemana]    = useState([])
  const [form,      setForm]      = useState({
    fecha_nueva: fecha, hora_nueva: slot.hora?.slice(0, 5) || '', motivo: slot.excepcion?.motivo || '',
  })
  const [ocupado,   setOcupado]   = useState(false)
  const [error,     setError]     = useState('')
  const alumnaId = slot.alumno?.id
  const futura   = fecha > hoyIso()
  const puntual  = !!slot.fecha
  // Una coach ve el calendario completo, pero solo maneja las clases que le tocan a ella.
  const ajena    = esCoach && slot.coach_id !== perfil.id
  const verFicha = alumnaId && (!ajena || slot._coachOriginal === perfil.id)

  useEffect(() => {
    if (asistio !== undefined || futura || ajena || !slot.coach_id) return
    api(`/api/asistencias?coach_id=${slot.coach_id}&alumno_horario_id=${slot.id}&fecha=${fecha}`)
      .then(a => setAsistio(a ? a.asistio : null)).catch(() => {})
  }, [asistio, futura, ajena, slot, fecha])

  const cargarSemana = useCallback(() => {
    if (!alumnaId || ajena) return
    const lunes = lunesDe(deIso(fecha))
    api(`/api/sesiones-rutina?alumno_id=${alumnaId}&fecha_desde=${iso(lunes)}&fecha_hasta=${iso(masDias(lunes, 6))}`)
      .then(s => setSemana(s.reverse())).catch(() => {})
  }, [alumnaId, ajena, fecha])
  useEffect(() => { cargarSemana() }, [cargarSemana])

  async function marcar(valor) {
    const antes = asistio
    setAsistio(valor); setError('')
    try { onAsistencia?.(await guardarAsistencia(slot, fecha, valor)) }
    catch (e) { setAsistio(antes); setError(e.message) }
  }

  async function terminar(accion, texto, deshacer) {
    setOcupado(true); setError('')
    try {
      await accion()
      onCerrar(); await onCambio?.(); avisar(texto, deshacer)
    } catch (e) { setError(e.message); setOcupado(false) }
  }

  function mover() {
    if (!form.fecha_nueva || !form.hora_nueva) { setError('Elige la nueva fecha y hora.'); return }
    if (!diaDe(form.fecha_nueva)) { setError('Los domingos no hay clases. Elige otra fecha.'); return }
    terminar(() => guardarExcepcion(slot, form), `Clase movida al ${fechaCorta(form.fecha_nueva)} a las ${form.hora_nueva}.`)
  }

  function cancelar() {
    if (puntual) {
      // Se desactiva: borrarla falla si ya tiene asistencia o rutina anotada.
      terminar(async () => {
        const filas = ok(await createClient().from('alumno_horarios').update({ activo: false }).eq('id', slot.id).select('id'))
        // Sin permiso, la base no da error: simplemente no cambia nada.
        if (!filas.length) throw new Error('Solo la coach de esta clase puede eliminarla.')
      }, 'Clase extra eliminada.')
    } else {
      // Deshacer borra la excepción recién creada y la clase vuelve a su horario.
      const deshacer = async () => {
        try {
          const { excepciones } = await api('/api/horarios')
          const exc = excepciones.find(e => e.alumno_horario_id === slot.id && e.fecha_original === slot.fechaStr)
          if (exc) await deshacerExcepcion(exc.id)
          onCambio?.()
        } catch (e) { avisar(e.message) }
      }
      terminar(() => guardarExcepcion(slot, { motivo: 'Eliminada', cancelado: true }), 'Clase cancelada solo esta semana.', deshacer)
    }
  }

  if (vista === 'mover') return (
    <Hoja titulo="Mover clase" onCerrar={onCerrar} error={error}
      pie={<div className="dos">
        <Boton tipo="sec_" onClick={() => { setError(''); setVista('clase') }}>Volver</Boton>
        <Boton disabled={ocupado} onClick={mover}>{ocupado ? 'Guardando…' : 'Mover clase'}</Boton>
      </div>}>
      <p className="g" style={{ marginBottom: 14 }}>
        {nombreSlot(slot)}, {fechaCorta(fecha)} a las {slot.hora?.slice(0, 5)}. La próxima semana vuelve a su horario de siempre.
      </p>
      <Campo titulo="Nueva fecha" type="date" value={form.fecha_nueva} onChange={e => setForm(f => ({ ...f, fecha_nueva: e.target.value }))} />
      <Selector titulo="Nueva hora" value={form.hora_nueva} onChange={e => setForm(f => ({ ...f, hora_nueva: e.target.value }))}
        opciones={[...new Set([...HORAS, form.hora_nueva])].filter(Boolean).sort().map(h => [h, h])} />
      <Campo titulo="Motivo (opcional)" placeholder="Ej: feriado, viaje, lesión" maxLength={500} value={form.motivo}
        onChange={e => setForm(f => ({ ...f, motivo: e.target.value }))} />
      {slot.excepcion && (
        <Boton tipo="sec_" ancho disabled={ocupado}
          onClick={() => terminar(() => deshacerExcepcion(slot.excepcion.id), 'Volvió a su horario original.')}>
          Volver al horario original
        </Boton>
      )}
    </Hoja>
  )

  if (vista === 'cancelar') return (
    <Hoja titulo={puntual ? '¿Eliminar esta clase?' : '¿Cancelar esta clase?'} onCerrar={onCerrar} error={error}
      pie={<div className="dos">
        <Boton tipo="sec_" onClick={() => { setError(''); setVista('clase') }}>Volver</Boton>
        <Boton tipo="pel" disabled={ocupado} onClick={cancelar}>{puntual ? 'Sí, eliminar' : 'Sí, cancelar'}</Boton>
      </div>}>
      <p>{nombreSlot(slot)}, {fechaCorta(fecha)} a las {slot.hora?.slice(0, 5)}. {puntual
        ? 'Es una clase de una sola vez: se borra y no se puede deshacer.'
        : 'Se cancela solo esta semana. La próxima vuelve a aparecer normal.'}</p>
    </Hoja>
  )

  return (
    <Hoja titulo={nombreSlot(slot)} onCerrar={onCerrar} error={error}>
      <p className="g" style={{ marginBottom: 14 }}>
        {mayus(DIA_LARGO[deIso(fecha).getDay()])} {fechaCorta(fecha)}, {slot.hora?.slice(0, 5)}. {tipoTexto(slot.tipo)}
        {slot.coach?.nombre && ` con ${primerNombre(slot.coach.nombre)}`}
        {slot._cubiertoDe && `, cubriendo a ${primerNombre(slot._cubiertoDe)}`}
        {!alumnaId && '. Invitada, sin ficha'}
      </p>
      {!alumnaId && !ajena && slot.invitado_telefono && <p style={{ marginBottom: 14 }}>Teléfono: <b>{slot.invitado_telefono}</b></p>}
      {!futura && !ajena && slot.coach_id && (
        <div className="dos">
          <Boton tipo={asistio === true ? 'ink' : 'sec_'} aria-pressed={asistio === true} onClick={() => marcar(true)}><Icono n="check" s={20} />Asistió</Boton>
          <Boton tipo={asistio === false ? 'pel' : 'sec_'} aria-pressed={asistio === false} onClick={() => marcar(false)}><Icono n="x" s={20} />Faltó</Boton>
        </div>
      )}
      <div style={{ marginTop: 8 }}>
        {verFicha && <Fila icono="user" titulo="Ver ficha" onClick={() => router.push(`${base}/alumnos/${alumnaId}`)} />}
        {!ajena && <><Fila icono="cal" titulo={slot.excepcion ? 'Editar el cambio' : 'Mover esta clase'} detalle="Solo por esta semana" onClick={() => setVista('mover')} />
        <Fila icono="trash" titulo={puntual ? 'Eliminar clase extra' : 'Cancelar esta clase'} flecha={false}
          style={{ color: 'var(--mal)' }} onClick={() => setVista('cancelar')} /></>}
        {ajena && <p className="g">Solo {primerNombre(slot.coach?.nombre) || 'la administración'} o la administración pueden cambiar esta clase.</p>}
      </div>
      {semana.length > 0 && <>
        <h3 className="h3" style={{ marginTop: 18 }}>Rutinas de esta semana</h3>
        {semana.map(s => <p key={s.id} style={{ marginBottom: 6 }}><b>{fechaCorta(s.fecha)}</b> {s.rutina_nombre}</p>)}
      </>}
      {!futura && !ajena && slot.coach_id && (
        <div style={{ marginTop: 20 }}>
          <RegistroRutina alumnoId={alumnaId || null} coachId={slot.coach_id} alumnoHorarioId={slot.id} fecha={fecha} onGuardado={cargarSemana} />
        </div>
      )}
    </Hoja>
  )
}
