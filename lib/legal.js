/**
 * Datos del gimnasio que aparecen en los términos y en la política de privacidad.
 * Los que están en null no se muestran: la dueña tiene que entregarlos ANTES de publicar.
 */
export const GIMNASIO = {
  nombre:        'Pinkline',
  razonSocial:   null, // nombre legal de la empresa o de la persona
  rut:           null, // RUT con el que emite boletas
  representante: null, // solo si es una empresa
  direccion:     'Doña Isabel 742, Lomas de lo Aguirre',
  correo:        'gympinkline@gmail.com',
  whatsapp:      '+56 9 8693 4684',
}

/**
 * Condiciones propias del gimnasio, como frases completas. Mientras estén en null, los
 * términos dicen que se informan por escrito antes de contratar.
 */
export const CONDICIONES = {
  cancelacion: null, // cómo se termina un plan y qué se devuelve
  inasistencia: null, // qué pasa si falta o avisa tarde, y si se recupera la clase
}
