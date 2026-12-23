import { COLORES_COACH, DIAS } from '@/lib/constants'

export const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const DIA_LARGO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

// Fechas "YYYY-MM-DD" en hora local (toISOString da el día siguiente de noche en Chile).
export const iso    = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const deIso  = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const hoyIso = () => iso(new Date())
export const masDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const lunesDe = d => masDias(d, -((d.getDay() + 6) % 7))
/** 'lunes'…'sabado', o null si es domingo (no hay clases). */
export const diaDe   = s => DIAS[(deIso(s).getDay() + 6) % 7] || null

export const fechaCorta = s => { if (!s) return '—'; const [, m, d] = s.slice(0, 10).split('-'); return `${+d} ${MES_CORTO[m - 1]}` }
export const fechaLarga = s => s ? `${fechaCorta(s)} ${s.slice(0, 4)}` : '—'
export const mayus = s => s ? s[0].toUpperCase() + s.slice(1) : s

// Mismo cálculo que hace el servidor al registrar un pago.
export function sumarMeses(s, meses) {
  const [y, m, d] = s.split('-').map(Number)
  return iso(new Date(y, m - 1 + meses, d))
}

export const pesos = n => (n === null || n === undefined || n === '') ? '—'
  : `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('es-CL')}`
export const soloNumeros = s => String(s ?? '').replace(/\D/g, '')
export const conPuntos   = s => s === '' || s === null || s === undefined ? '' : Number(s).toLocaleString('es-CL')

export const plural = (n, uno, varios = uno + 's') => `${n} ${n === 1 ? uno : varios}`
export const normalizar = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const primerNombre = s => (s || '').split(' ')[0]

export const esPersonalizado = a => (a?.tipo_clase || '').toLowerCase() === 'personalizado'
export const tipoTexto  = tipo => tipo === 'personalizado' ? 'Personalizado' : 'Semipersonalizado'
export const planTexto  = plan => /^\dx\/sem$/.test(plan || '') ? `${plan[0]}x por semana` : (plan || 'Sin plan')

export const mil = n => Math.round(n).toLocaleString('es-CL')
export const dec = n => Number(n).toLocaleString('es-CL', { maximumFractionDigits: 2 })

/** Acepta coma o punto decimal. NaN si no es un número. */
export const aNumero = s => { const t = String(s ?? '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN }

export function edad(nacimiento, hoy = hoyIso()) {
  return +hoy.slice(0, 4) - +nacimiento.slice(0, 4) - (hoy.slice(5) < nacimiento.slice(5) ? 1 : 0)
}

/** Clases de una alumna en una fecha, con cancelaciones y cambios de hora aplicados. */
export function clasesDelDia({ horarios, excepciones }, fecha) {
  const fijas = horarios
    .filter(h => h.fecha ? h.fecha === fecha : h.dia === diaDe(fecha))
    .filter(h => !excepciones.some(e => e.alumno_horario_id === h.id && e.fecha_original === fecha && (e.cancelado || e.fecha_nueva)))
  const movidas = excepciones.filter(e => e.fecha_nueva === fecha && !e.cancelado).flatMap(e => {
    const h = horarios.find(x => x.id === e.alumno_horario_id)
    return h ? [{ ...h, hora: e.hora_nueva || h.hora, movida: true, fechaOriginal: e.fecha_original }] : []
  })
  return [...fijas, ...movidas].map(h => ({ ...h, hora: h.hora?.slice(0, 5) })).sort((a, b) => (a.hora || '').localeCompare(b.hora || ''))
}

/** Enlace a WhatsApp con el mensaje escrito. Un número chileno puede venir sin el 56. */
export function enlaceWhatsapp(telefono, texto) {
  let n = (telefono || '').replace(/\D/g, '')
  if (n.length === 8) n = '569' + n
  else if (n.length === 9 && n[0] === '9') n = '56' + n
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`
}

/** Color de un coach: el guardado o, si no tiene, el de su posición en la lista. */
export function colorCoach(coaches, id) {
  const i = coaches.findIndex(c => c.id === id)
  if (i < 0) return null
  const c = coaches[i].color
  return COLORES_COACH[(c ?? i) % COLORES_COACH.length].border
}

/** fetch a la API que devuelve los datos o lanza un Error con el mensaje del servidor. */
export async function api(url, method = 'GET', body) {
  let res
  try {
    res = await fetch(url, body === undefined ? { method } : {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.')
  }
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos?.error || 'Algo falló. Intenta de nuevo.')
  return datos
}

/** Resultado de supabase-js: devuelve data o lanza el error. */
export function ok({ data, error }) {
  if (error) throw new Error(error.message)
  return data
}
