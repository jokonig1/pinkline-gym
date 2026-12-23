/**
 * Schemas de validación Zod para todas las API routes.
 * Uso: const body = schema.parse(await req.json())
 *      catch (e) → return 400
 */
import { z } from 'zod'

// ── Primitivos reutilizables ──────────────────────────────────────────────────

export const uuid   = z.string().uuid('ID inválido')
// Rechaza también las que no existen, como el 31 de febrero.
export const fecha  = z.iso.date('Formato de fecha inválido (YYYY-MM-DD)')
export const hora   = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Formato de hora inválido (HH:MM)')
const correoEquipo  = z.string().max(200, 'El correo es demasiado largo').email('Email inválido')
const ids           = z.array(uuid).max(500)

// ── Coaches ───────────────────────────────────────────────────────────────────

export const crearCoachSchema = z.object({
  nombre:   z.string().min(1, 'El nombre es obligatorio').max(100),
  email:    correoEquipo,
  password: z.string().min(8, 'La contraseña necesita al menos 8 caracteres').max(72, 'La contraseña es demasiado larga'),
  color:    z.number().int().min(0).max(10).nullable().optional(),
})

export const actualizarCoachSchema = z.object({
  id:     uuid,
  nombre: z.string().min(1).max(100).optional(),
  email:  correoEquipo.optional(),
  color:  z.number().int().min(0).max(10).nullable().optional(),
  activo: z.boolean().optional(),
})

// ── Alumnos ───────────────────────────────────────────────────────────────────

export const eliminarAlumnoSchema = z.object({
  id: uuid,
})

const horarioNuevoSchema = z.object({
  dia:  z.enum(['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']),
  hora,
  tipo: z.enum(['personalizado', 'semipersonalizado']),
})

export const horariosAlumnoSchema = z.object({
  alumno_id:  uuid,
  eliminar:   z.array(uuid).max(30).optional(),
  nuevos:     z.array(horarioNuevoSchema).max(30).optional(),
  actualizar: z.array(horarioNuevoSchema.extend({ id: uuid })).max(30).optional(),
})

export const actualizarAlumnoSchema = z.object({
  id:                    uuid,
  nombre:                z.string().min(1).max(200).optional(),
  rut:                   z.string().max(20).optional().nullable(),
  telefono:              z.string().max(30).optional().nullable(),
  email:                 correoEquipo.optional().nullable(),
  direccion:             z.string().max(300).optional().nullable(),
  fecha_nacimiento:      fecha.optional().nullable(),
  contacto_emergencia:   z.string().max(200).optional().nullable(),
  telefono_emergencia:   z.string().max(30).optional().nullable(),
  objetivos:             z.string().max(1000).optional().nullable(),
  restricciones_medicas: z.string().max(1000).optional().nullable(),
  plan:                  z.string().max(100).optional(),
  tipo_clase:            z.enum(['Personalizado', 'Semi Personalizado']).optional(),
  vencimiento_plan:      fecha.optional().nullable(),
  activo:                z.boolean().optional(),
})

// ── Asistencias ───────────────────────────────────────────────────────────────

export const asistenciaSchema = z.object({
  alumno_id:         uuid.nullable().optional(),
  coach_id:          uuid,
  alumno_horario_id: uuid.optional().nullable(),
  fecha,
  hora:              hora.optional().nullable(),
  asistio:           z.boolean(),
  notas:             z.string().max(500).optional().nullable(),
})

// ── Excepciones de horario ────────────────────────────────────────────────────

export const excepcionSchema = z.object({
  alumno_horario_id: uuid,
  alumno_id:         uuid.nullable().optional(),
  fecha_original:    fecha,
  fecha_nueva:       fecha.optional().nullable(),
  hora_nueva:        hora.optional().nullable(),
  motivo:            z.string().max(500).optional(),
  cancelado:         z.boolean().optional(),
})

export const deshacerExcepcionSchema = z.object({
  id: uuid,
})

// ── Traspasos de coach ────────────────────────────────────────────────────────

export const traspasoSchema = z.object({
  coach_origen_id:  uuid,
  coach_destino_id: uuid,
  fecha_desde:      fecha,
  fecha_hasta:      fecha,
  motivo:           z.string().max(300).optional().nullable(),
  // Si viene vacío/ausente, el traspaso aplica a todos los alumnos del coach origen.
  alumno_ids:       ids.optional(),
})

export const cancelarTraspasoSchema = z.object({
  id: uuid,
})

export const traspasarAlumnosSchema = z.object({
  alumno_ids:     ids.min(1, 'Elegí al menos un alumno.'),
  coach_nuevo_id: uuid,
})

// ── Rutinas predefinidas ──────────────────────────────────────────────────────

const ejercicioPredefinidoSchema = z.object({
  nombre: z.string().min(1).max(200),
  orden:  z.number().int().min(0).max(9999).optional(),
})

export const crearRutinaSchema = z.object({
  coach_id:     uuid,
  nombre:       z.string().min(1, 'El nombre es obligatorio').max(200),
  categoria_ids: ids.optional(),
  ejercicios:   z.array(ejercicioPredefinidoSchema).max(50),
  orden:        z.number().int().min(0).max(9999).optional(),
})

export const actualizarRutinaSchema = z.object({
  nombre:        z.string().min(1).max(200).optional(),
  categoria_ids: ids.optional(),
  ejercicios:    z.array(ejercicioPredefinidoSchema).max(50).optional(),
})

// ── Categorías de rutinas ─────────────────────────────────────────────────────

export const crearCategoriaRutinaSchema = z.object({
  coach_id: uuid,
  nombre:   z.string().min(1, 'El nombre es obligatorio').max(50),
})

export const actualizarCategoriaRutinaSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio').max(50),
})

// ── Sesiones de rutina ────────────────────────────────────────────────────────

const serieSchema = z.object({
  peso: z.union([z.number().min(0).max(999), z.string().max(10), z.null()]).optional(),
  reps: z.union([z.number().int().min(0).max(999), z.string().max(10), z.null()]).optional(),
})

const ejercicioSesionSchema = z.object({
  nombre: z.string().min(1).max(200),
  series: z.array(serieSchema).max(20).optional(),
})

export const sesionRutinaSchema = z.object({
  alumno_id:             uuid.nullable().optional(),
  // Solo la alumna puede anotar sin coach (no tiene uno asignado o entrena sin clase).
  coach_id:              uuid.nullable(),
  alumno_horario_id:     uuid.optional().nullable(),
  fecha,
  rutina_nombre:         z.string().min(1).max(200),
  rutina_predefinida_id: uuid.optional().nullable(),
  ejercicios:            z.array(ejercicioSesionSchema).max(50),
  notas:                 z.string().max(1000).optional().nullable(),
})

// ── Catálogo de ejercicios ─────────────────────────────────────────────────────

export const ejercicioCatalogoSchema = z.object({
  nombre: z.string().min(1, 'El nombre es obligatorio').max(200),
})

// ── Peso corporal ─────────────────────────────────────────────────────────────

export const pesoSchema = z.object({
  alumno_id: uuid,
  fecha:     fecha.optional(),
  peso_kg:   z.number({ invalid_type_error: 'peso_kg debe ser un número' })
               .min(0.1, 'Peso mínimo 0.1 kg')
               .max(399.9, 'Peso máximo 399.9 kg'),
  notas:     z.string().max(500).optional().nullable(),
})

// ── Pagos de alumnas (contabilidad) ───────────────────────────────────────────

export const pagoAlumnoSchema = z.object({
  alumno_id:     uuid,
  fecha_pago:    fecha,
  meses_pagados: z.number().int().min(1).max(12),
  monto:         z.number().int().min(0).max(999_999_999, 'Revisa el monto').nullable().optional(),
  notas:         z.string().max(500).optional().nullable(),
})

export const actualizarPagoAlumnoSchema = pagoAlumnoSchema.partial()

// ── Ingreso de alumnas nuevas ─────────────────────────────────────────────────

const correo = z.string().trim().toLowerCase().max(200).email('Escribe un correo válido')

const claveNueva = z.string().min(8, 'La contraseña necesita al menos 8 caracteres')
  // 72 bytes es lo máximo que revisa el cifrado: lo que sobra se ignoraría.
  .refine(s => Buffer.byteLength(s) <= 72, 'La contraseña es demasiado larga')

export const solicitudAccesoSchema = z.object({
  nombre:   z.string().trim().min(3, 'Escribe tu nombre y apellido').max(120),
  email:    correo,
  telefono: z.string().trim().max(30)
              .refine(t => t.replace(/\D/g, '').length >= 8, 'Escribe tu WhatsApp completo'),
  password: claveNueva,
})

export const responderSolicitudSchema = z.object({
  id:         uuid,
  aceptar:    z.boolean(),
  tipo_clase: z.enum(['Personalizado', 'Semi Personalizado']).optional(),
  plan:       z.string().regex(/^[1-6]x\/sem$/, 'Plan inválido').optional(),
  coach_id:   uuid.nullable().optional(),
})

export const enlaceAccesoSchema = z.object({ alumno_id: uuid })

export const crearClaveSchema = z.object({
  token:    z.string().min(20).max(100),
  password: claveNueva,
})

// Los datos de salud solo se guardan con el consentimiento marcado.
export const datosAlumnaSchema = z.object({
  fecha_nacimiento:      fecha,
  altura_cm:             z.number().int().min(100, 'Revisa tu altura').max(220, 'Revisa tu altura'),
  peso_kg:               z.number().min(30, 'Revisa tu peso').max(300, 'Revisa tu peso').optional(),
  fecha:                 fecha.optional(),
  restricciones_medicas: z.string().trim().max(1000).nullable(),
  objetivos:             z.string().trim().min(1, 'Cuéntanos tu objetivo').max(1000),
  consentimiento:        z.literal(true, 'Falta aceptar el uso de tus datos de salud'),
  // Solo para menores de 18: quién autoriza. La ruta revisa que venga.
  apoderado: z.object({
    nombre:   z.string().trim().min(3, 'Escribe el nombre de quien autoriza').max(120),
    telefono: z.string().trim().max(30)
                .refine(t => t.replace(/\D/g, '').length >= 8, 'Escribe el teléfono completo de quien autoriza'),
    autoriza: z.literal(true, 'Falta la autorización de tu mamá, papá o representante legal'),
  }).optional(),
})

// ── Avisos en el celular ──────────────────────────────────────────────────────

// El servidor le escribe a esta dirección: solo se aceptan las de Apple, Google,
// Mozilla y Microsoft, para que nadie lo haga llamar a otra parte.
const SERVICIOS_DE_AVISOS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/

const direccionAvisos = z.string().max(1000).refine(s => {
  try {
    const u = new URL(s)
    return u.protocol === 'https:' && !u.port && !u.username && !u.password && SERVICIOS_DE_AVISOS.test(u.hostname)
  } catch { return false }
}, 'Este navegador no permite recibir avisos')

const claveAvisos = largo => z.string().max(200)
  .refine(s => /^[\w-]+$/.test(s) && Buffer.from(s, 'base64url').length === largo, 'Datos del celular inválidos')

export const celularAvisosSchema = z.object({
  endpoint: direccionAvisos,
  keys:     z.object({ p256dh: claveAvisos(65), auth: claveAvisos(16) }),
  probar:   z.boolean().optional(),
})

export const quitarCelularSchema = z.object({ endpoint: direccionAvisos })

// ── Comidas y dieta ───────────────────────────────────────────────────────────

const gramos = z.number().min(0).max(999)

const comidaSchema = z.object({
  fecha,
  momento:    z.enum(['desayuno', 'almuerzo', 'once', 'cena', 'colacion']),
  nombre:     z.string().trim().min(1, 'Escribe qué comiste').max(120),
  porcion:    z.string().trim().max(60).nullable().optional(),
  cantidad:   z.number().min(0.25).max(50).default(1),
  kcal:       z.number().min(0).max(5000, 'Revisa las calorías'),
  proteina_g: gramos.default(0),
  carbos_g:   gramos.default(0),
  grasas_g:   gramos.default(0),
})

export const comidasSchema = z.array(comidaSchema).min(1).max(60)

export const cantidadComidaSchema = z.object({
  id:       uuid,
  cantidad: z.number().min(0.25).max(50),
})

export const dietaSchema = z.object({
  nombre:       z.string().trim().max(80).nullable(),
  indicaciones: z.string().trim().max(1000).nullable(),
  meta_kcal:    z.number().int()
                  .min(1200, 'Una meta de menos de 1.200 calorías conviene verla antes con una nutricionista')
                  .max(6000, 'Revisa la meta de calorías').nullable(),
  proteina_g:   gramos.int().nullable(),
  carbos_g:     gramos.int().nullable(),
  grasas_g:     gramos.int().nullable(),
})

// ── Helper: parsear body y devolver 400 si falla ──────────────────────────────

export function parseBody(schema, data) {
  // leerJson devuelve null si el pedido viene vacío, roto o demasiado grande.
  if (data === null) return { data: null, error: Response.json({ error: 'No pudimos leer los datos enviados.' }, { status: 400 }) }
  const result = schema.safeParse(data)
  if (!result.success) {
    const mensajes = [...new Set(result.error.issues.map(e => e.message))].slice(0, 3).join(', ')
    return { data: null, error: Response.json({ error: mensajes }, { status: 400 }) }
  }
  return { data: result.data, error: null }
}
