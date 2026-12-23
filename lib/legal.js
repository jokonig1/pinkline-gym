/**
 * Datos del gimnasio que aparecen en los términos y en la política de privacidad.
 * Los que están en null no se muestran. Faltan la razón social y el RUT: pedírselos a la dueña.
 */
export const GIMNASIO = {
  nombre:        'Pinkline',
  razonSocial:   null, // nombre legal de la empresa o de la persona
  rut:           null, // RUT con el que emite boletas
  representante: null, // solo si es una empresa
  direccion:     'Doña Isabel 742, Lomas de lo Aguirre, Pudahuel',
  correo:        'gympinkline@gmail.com',
  whatsapp:      '+56 9 8693 4684',
}

/**
 * Condiciones propias del gimnasio, como frases completas. Mientras estén en null, los
 * términos dicen que se informan por escrito antes de contratar.
 */
export const CONDICIONES = {
  // cómo se termina un plan y qué se devuelve
  cancelacion: 'Para terminar su plan, avísenos un mes antes, por WhatsApp o correo. El aviso no hace falta si el gimnasio no cumple lo contratado. Le informamos por escrito, antes de contratar, cómo se devuelve lo que haya pagado por adelantado.',
  inasistencia: null, // sin definir: qué pasa si falta o avisa tarde, y si se recupera la clase
}
