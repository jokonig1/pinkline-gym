'use client'
import { useState } from 'react'
import CerrarSesion from '../movil/CerrarSesion'
import { Boton, Cabecera, Campo, Chip, Icono } from '../movil/ui'
import { aNumero, api, edad, hoyIso, primerNombre } from '../movil/util'

const NADA  = 'Nada que informar'
const SALUD = [NADA, 'Rodilla', 'Espalda', 'Hombro', 'Asma', 'Presión alta', 'Diabetes', 'Embarazo o postparto']
const METAS = ['Ganar fuerza', 'Bajar de peso', 'Tonificar', 'Sentirme con energía', 'Recuperarme de una lesión']
const unir  = (lista, texto) => [lista.join(', '), texto.trim()].filter(Boolean).join('. ')

function Opciones({ lista, elegidas, onCambio }) {
  function tocar(x) {
    if (elegidas.includes(x)) onCambio(elegidas.filter(y => y !== x))
    else onCambio(x === NADA ? [NADA] : [...elegidas.filter(y => y !== NADA), x])
  }
  return <div className="opciones">{lista.map(x => <Chip key={x} activo={elegidas.includes(x)} onClick={() => tocar(x)}>{x}</Chip>)}</div>
}

function Acepta({ marcada, onCambio, children }) {
  return (
    <button type="button" role="checkbox" aria-checked={marcada} className="row" style={{ alignItems: 'flex-start', border: 0 }} onClick={() => onCambio(!marcada)}>
      <span className={`num ${marcada ? 'd' : ''}`}>{marcada && <Icono n="check" s={18} />}</span>
      <span style={{ flex: 1 }}>{children}</span>
    </button>
  )
}

/** Tres pasos cortos que la alumna completa la primera vez que entra. */
export default function PrimerIngreso({ alumna, onListo }) {
  const [paso,  setPaso]  = useState(1)
  const [form,  setForm]  = useState({
    nacimiento: alumna.fecha_nacimiento || '', altura: alumna.altura_cm ? String(alumna.altura_cm) : '', peso: '',
    salud: [], saludTexto: alumna.restricciones_medicas || '', acepta: false, apoNombre: '', apoTelefono: '', apoAutoriza: false, metas: [], metaTexto: alumna.objetivos || '',
  })
  const [error,     setError]     = useState('')
  const [guardando, setGuardando] = useState(false)
  const poner = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const anios = form.nacimiento ? edad(form.nacimiento) : null
  const menor = anios !== null && anios < 18
  const ir    = n => { setError(''); setPaso(n); window.scrollTo(0, 0) }

  function seguir(e) {
    e.preventDefault()
    const altura = aNumero(form.altura), peso = aNumero(form.peso)
    if (paso === 1) {
      if (!(anios >= 10 && anios <= 100)) return setError('Revisa tu fecha de nacimiento.')
      if (!(Number.isInteger(altura) && altura >= 100 && altura <= 220)) return setError('Escribe tu altura en centímetros, por ejemplo 165.')
      if (!(peso >= 30 && peso <= 300)) return setError('Escribe tu peso en kilos, por ejemplo 65,2.')
      return ir(2)
    }
    if (paso === 2) {
      if (!form.salud.length && !form.saludTexto.trim()) return setError('Marca una opción. Si no tienes nada, elige “Nada que informar”.')
      if (!form.acepta) return setError('Para guardar tus datos de salud necesitamos que aceptes.')
      if (menor) {
        if (form.apoNombre.trim().length < 3) return setError('Escribe el nombre de quien te autoriza.')
        if (form.apoTelefono.replace(/\D/g, '').length < 8) return setError('Escribe el teléfono completo de quien te autoriza.')
        if (!form.apoAutoriza) return setError('Como eres menor de 18, necesitamos la autorización de tu mamá, papá o representante legal.')
      }
      return ir(3)
    }
    if (!form.metas.length && !form.metaTexto.trim()) return setError('Elige al menos un objetivo.')
    guardar(altura, peso)
  }

  async function guardar(altura, peso) {
    setGuardando(true); setError('')
    try {
      onListo(await api('/api/alumno/datos', 'POST', {
        fecha_nacimiento: form.nacimiento, altura_cm: altura, peso_kg: peso, fecha: hoyIso(),
        restricciones_medicas: unir(form.salud.filter(x => x !== NADA), form.saludTexto) || null,
        objetivos: unir(form.metas, form.metaTexto), consentimiento: true,
        ...(menor && { apoderado: { nombre: form.apoNombre, telefono: form.apoTelefono, autoriza: true } }),
      }))
    } catch (e) { setError(e.message); setGuardando(false) }
  }

  const [titulo, sub] = {
    1: [<>Hola, <b>{primerNombre(alumna.nombre)}</b></>, 'Con esto tu coach prepara tu entrenamiento'],
    2: [<>Tu <b>salud</b></>, 'Marca lo que tu coach deba saber'],
    3: [<>Tu <b>objetivo</b></>, '¿Qué quieres lograr en el gimnasio?'],
  }[paso]

  return (
    <>
      <Cabecera titulo={titulo} sub={sub} volver={paso > 1 ? () => ir(paso - 1) : undefined} accion={<CerrarSesion className="r" />}>
        <div className="pasos" role="img" aria-label={`Paso ${paso} de 3`}>{[1, 2, 3].map(i => <i key={i} className={i <= paso ? 'd' : ''} />)}</div>
      </Cabecera>
      <form className="cuerpo p" style={{ paddingTop: 22 }} onSubmit={seguir} noValidate>
        {error && <p className="err" role="alert">{error}</p>}
        {paso === 1 && <>
          <Campo titulo="Fecha de nacimiento" type="date" max={hoyIso()} autoComplete="bday" value={form.nacimiento} onChange={e => poner('nacimiento', e.target.value)} />
          {anios >= 10 && anios <= 100 && <p className="g" style={{ margin: '-6px 0 14px' }}>Tienes {anios} años.</p>}
          <div className="dos">
            <Campo titulo="Altura, en cm" inputMode="numeric" placeholder="165" maxLength={3} value={form.altura} onChange={e => poner('altura', e.target.value)} />
            <Campo titulo="Peso, en kilos" inputMode="decimal" placeholder="65,2" maxLength={6} value={form.peso} onChange={e => poner('peso', e.target.value)} />
          </div>
        </>}
        {paso === 2 && <>
          <Opciones lista={SALUD} elegidas={form.salud} onCambio={v => poner('salud', v)} />
          <Campo area titulo="Cuéntanos más (opcional)" placeholder="Ej: operación de rodilla en 2024" maxLength={700} value={form.saludTexto} onChange={e => poner('saludTexto', e.target.value)} />
          <Acepta marcada={form.acepta} onCambio={v => poner('acepta', v)}>Acepto que Pinkline use estos datos de salud para adaptar mi entrenamiento.</Acepta>
          {menor && (
            <fieldset style={{ margin: '10px 0 6px' }}>
              <legend>Autorización para menores de 18</legend>
              <p className="g" style={{ marginBottom: 12 }}>Completa esta parte junto a tu mamá, papá o representante legal.</p>
              <Campo titulo="Nombre de quien autoriza" autoComplete="off" maxLength={120} value={form.apoNombre} onChange={e => poner('apoNombre', e.target.value)} />
              <Campo titulo="Su teléfono" type="tel" autoComplete="off" placeholder="+56 9" maxLength={30} value={form.apoTelefono} onChange={e => poner('apoTelefono', e.target.value)} />
              <Acepta marcada={form.apoAutoriza} onCambio={v => poner('apoAutoriza', v)}>Soy su madre, padre o representante legal. Leí la política de privacidad y autorizo que entrene en Pinkline y que se usen sus datos, incluidos los de salud.</Acepta>
            </fieldset>
          )}
          <p className="caja" style={{ margin: '6px 0 14px', fontSize: 15 }}><b>Quién ve tus datos:</b> la administración y tu coach ven tus datos, tu salud y tu objetivo. También pueden ver las comidas que anotes y dejarte lista tu dieta.</p>
          <p style={{ marginBottom: 14 }}><a className="lk" style={{ margin: 0 }} href="/privacidad" target="_blank">Leer la política de privacidad</a></p>
        </>}
        {paso === 3 && <>
          <Opciones lista={METAS} elegidas={form.metas} onCambio={v => poner('metas', v)} />
          <Campo area titulo="Con tus palabras (opcional)" placeholder="Ej: hacer mi primera dominada" maxLength={700} value={form.metaTexto} onChange={e => poner('metaTexto', e.target.value)} />
        </>}
        <Boton type="submit" ancho disabled={guardando}>{paso < 3 ? 'Continuar' : guardando ? 'Guardando…' : 'Terminar'}</Boton>
      </form>
    </>
  )
}
