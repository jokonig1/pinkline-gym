// Descarga un respaldo de la base de Pinkline a una carpeta FUERA del proyecto. Solo lee, no cambia nada.
// Uso, desde la carpeta del proyecto:  node --env-file=.env.local scripts/respaldo.mjs
// Lo que descarga son datos personales: no subir a GitHub ni mandar por chat.
// No incluye contraseñas: si se borra una cuenta, hay que crearle otra.
import { createClient } from '@supabase/supabase-js'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: clave } = process.env
if (!url || !clave) { console.error('Faltan las claves. Corre: node --env-file=.env.local scripts/respaldo.mjs'); process.exit(1) }

// Tabla y columnas que ordenan sus filas de forma única (para leer por páginas sin saltarse ninguna).
const TABLAS = {
  profiles: 'id', alumnos: 'id', alumno_horarios: 'id', alumno_horarios_excepciones: 'id', asistencias: 'id',
  sesiones_rutina: 'id', peso_alumno: 'id', pagos_alumnos: 'id', comidas: 'id', dietas: 'alumno_id', solicitudes_acceso: 'id',
  traspasos_coach: 'id', rutinas_predefinidas: 'id', rutinas_categorias: 'id', rutinas_predefinidas_categorias: 'rutina_id,categoria_id',
  ejercicios_catalogo: 'id', costos_mensuales: 'id', costos_variables_mensuales: 'id',
  clases: 'id', horarios: 'id', rutinas: 'id', rutina_ejercicios: 'id',
}
const NO_EXISTE = ['42P01', 'PGRST205']
const PAGINA = 500

const db = createClient(url, clave, { auth: { persistSession: false } })
const carpeta = resolve('..', `respaldo-pinkline-${new Date().toLocaleString('sv').replace(/[ :]/g, '-')}`)
const fallas = []
await mkdir(carpeta, { recursive: true })

async function leer(tabla, orden) {
  const filas = []
  for (;;) {
    let q = db.from(tabla).select('*', { count: 'exact' })
    for (const c of orden.split(',')) q = q.order(c)
    const { data, error, count } = await q.range(filas.length, filas.length + PAGINA - 1)
    if (error) throw error
    filas.push(...data)
    if (filas.length >= count) return filas
    if (!data.length) throw new Error(`se leyeron ${filas.length} de ${count}`)
  }
}

async function cuentas() {
  const lista = []
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    lista.push(...data.users)
    if (data.users.length < 200) return lista
  }
}

async function guardar(nombre, leerlo) {
  try {
    const filas = await leerlo()
    await writeFile(join(carpeta, `${nombre}.json`), JSON.stringify(filas, null, 2))
    console.log(`${nombre}: ${filas.length}`)
  } catch (e) {
    if (NO_EXISTE.includes(e.code)) { console.log(`${nombre}: no existe en esta base, se omite`); return }
    fallas.push(nombre); console.error(`${nombre}: FALLÓ (${e.message})`)
  }
}

for (const [tabla, orden] of Object.entries(TABLAS)) await guardar(tabla, () => leer(tabla, orden))
await guardar('cuentas', cuentas)

if (fallas.length) { console.error(`\nRESPALDO INCOMPLETO: ${fallas.join(', ')}. No borres nada todavía.`); process.exit(1) }
console.log(`\nRespaldo completo en ${carpeta}`)
