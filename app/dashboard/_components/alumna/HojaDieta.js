'use client'
import { useState } from 'react'
import { Boton, Campo, Hoja } from '../movil/ui'
import { useGuardado } from '../movil/useGuardado'
import { aNumero, api } from '../movil/util'

/** Campos de texto con sus gramos de proteína, carbohidratos y grasas. */
export function useCampos(inicial) {
  const [f, setF] = useState(inicial)
  const campo = (k, titulo, extra) => <Campo titulo={titulo} value={f[k]} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} {...extra} />
  const gramos = <div className="tres">
    {[['proteina_g', 'Proteína, g'], ['carbos_g', 'Carbos, g'], ['grasas_g', 'Grasas, g']].map(([k, t]) => <div key={k}>{campo(k, t, { inputMode: 'decimal', maxLength: 5 })}</div>)}
  </div>
  // Vacío es válido; algo que no es un número, no.
  const gramosOk = () => ['proteina_g', 'carbos_g', 'grasas_g'].every(k => !f[k].trim() || aNumero(f[k]) <= 999)
  return { f, campo, gramos, gramosOk }
}

/** Editar la dieta. Con `alumnoId` la deja lista el equipo; sin él, es la propia alumna. */
export default function HojaDieta({ dieta, alumnoId, titulo = 'La dieta que sigo', onCerrar, onGuardada }) {
  const t = k => dieta?.[k] == null ? '' : String(dieta[k])
  const { f, campo, gramos, gramosOk } = useCampos({
    nombre: t('nombre'), indicaciones: t('indicaciones'), meta_kcal: t('meta_kcal'), proteina_g: t('proteina_g'), carbos_g: t('carbos_g'), grasas_g: t('grasas_g'),
  })
  const { ocupado, error, setError, guardar } = useGuardado()
  function listo() {
    const meta = f.meta_kcal.trim().replace(/\./g, '')
    if (meta && !/^\d+$/.test(meta)) { setError('La meta va en números, por ejemplo 1.900.'); return }
    if (!gramosOk()) { setError('Los gramos van en números.'); return }
    const g = k => f[k].trim() ? Math.round(aNumero(f[k])) : null
    guardar(async () => onGuardada(await api(`/api/alumno/dieta${alumnoId ? `?alumno_id=${alumnoId}` : ''}`, 'PUT', {
      nombre: f.nombre.trim() || null, indicaciones: f.indicaciones.trim() || null, meta_kcal: meta ? +meta : null,
      proteina_g: g('proteina_g'), carbos_g: g('carbos_g'), grasas_g: g('grasas_g'),
    })))
  }
  return (
    <Hoja titulo={titulo} onCerrar={onCerrar} error={error} pie={<Boton ancho disabled={ocupado} onClick={listo}>{alumnoId ? 'Guardar dieta' : 'Guardar mi dieta'}</Boton>}>
      {campo('nombre', 'Nombre', { placeholder: 'Ej: alta en proteína', maxLength: 80 })}
      {campo('indicaciones', 'Indicaciones', { area: true, placeholder: alumnoId ? 'Qué comer en cada comida, qué evitar, horarios…' : 'Lo que te indicaron en tu dieta', rows: 5, maxLength: 1000 })}
      {campo('meta_kcal', 'Meta diaria, en calorías', { inputMode: 'numeric', placeholder: 'Ej: 1.900', maxLength: 6 })}
      {gramos}
    </Hoja>
  )
}
