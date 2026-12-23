// Borrador de la rutina del día en el teléfono de la alumna: guarda también las
// series que faltan, que el servidor no recibe hasta que están hechas.
const CLAVE = 'pinkline-rutina'

export function leerBorrador(alumnoId, fecha) {
  try {
    const b = JSON.parse(localStorage.getItem(CLAVE))
    return b?.alumnoId === alumnoId && b.fecha === fecha ? b : null
  } catch { return null }
}
export function guardarBorrador(alumnoId, fecha, datos) {
  try { localStorage.setItem(CLAVE, JSON.stringify({ alumnoId, fecha, ...datos })) } catch { /* sin espacio: queda lo del servidor */ }
}
export function borrarBorrador() {
  try { localStorage.removeItem(CLAVE) } catch { /* nada que borrar */ }
}
