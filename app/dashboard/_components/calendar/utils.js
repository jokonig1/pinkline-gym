/**
 * Convierte un Date a "YYYY-MM-DD" usando la zona horaria LOCAL.
 * No usar .toISOString() — en UTC-3/UTC-4 da el día anterior.
 */
export function toDateStr(fecha) {
  const y = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Nombre a mostrar de un slot: alumno registrado, o invitado sin ficha.
 */
export function nombreSlot(slot) {
  return slot.alumno?.nombre || slot.invitado_nombre || '—'
}

/**
 * Traspaso vigente para un horario en una fecha dada (o null si no aplica).
 * Uno acotado a ese alumno específico manda sobre uno general del mismo coach origen.
 */
export function coachEfectivo(h, fechaStr, traspasos) {
  const activos = (traspasos || []).filter(t =>
    t.coach_origen_id === h.coach_id && fechaStr >= t.fecha_desde && fechaStr <= t.fecha_hasta
  )
  return activos.find(t => t.alumno_id === h.alumno_id) || activos.find(t => t.alumno_id === null) || null
}
