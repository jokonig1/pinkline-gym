import { mil } from '../movil/util'

export const MACROS = [['Proteína', 'proteina_g'], ['Carbohid.', 'carbos_g'], ['Grasas', 'grasas_g']]

export const sumar = lista => lista.reduce((t, c) => ({
  kcal: t.kcal + c.kcal * c.cantidad, proteina_g: t.proteina_g + c.proteina_g * c.cantidad,
  carbos_g: t.carbos_g + c.carbos_g * c.cantidad, grasas_g: t.grasas_g + c.grasas_g * c.cantidad,
}), { kcal: 0, proteina_g: 0, carbos_g: 0, grasas_g: 0 })

export function textoMeta(kcal, meta) {
  if (!meta) return 'Todavía no tienes una meta diaria'
  return kcal <= meta ? `Quedan ${mil(meta - kcal)} de tu meta de ${mil(meta)}` : `${mil(kcal - meta)} más que tu meta de ${mil(meta)}`
}
