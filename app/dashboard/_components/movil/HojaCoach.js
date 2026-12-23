'use client'
import { useState } from 'react'
import { COLORES_COACH } from '@/lib/constants'
import { Boton, Campo, Hoja, Icono } from './ui'
import { api } from './util'
import { usePanel } from './PanelMovil'

const NOMBRES = ['Rojo', 'Azul', 'Verde', 'Naranja', 'Violeta', 'Celeste']

export function ElegirColor({ valor, onCambio }) {
  return (
    <fieldset>
      <legend>Color en el calendario</legend>
      <div className="col6">
        {COLORES_COACH.map((c, i) => (
          <button key={i} type="button" aria-label={NOMBRES[i]} aria-pressed={valor === i}
            style={{ background: `color-mix(in srgb, ${c.border} 82%, #000)` }} onClick={() => onCambio(i)}>
            {valor === i && <Icono n="check" />}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Crear (sin `coach`) o editar una coach. */
export default function HojaCoach({ coach, onCerrar, onGuardada }) {
  const { avisar } = usePanel()
  const [form,      setForm]      = useState({ nombre: coach?.nombre || '', email: coach?.email || '', password: '', color: coach?.color ?? null })
  const [guardando, setGuardando] = useState(false)
  const [error,     setError]     = useState('')
  const poner = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function guardar() {
    const nombre = form.nombre.trim(), email = form.email.trim()
    if (!nombre || !/^\S+@\S+\.\S+$/.test(email)) { setError('Faltan el nombre o un correo válido.'); return }
    if (!coach && form.password.length < 8) { setError('La contraseña necesita al menos 8 caracteres.'); return }
    setGuardando(true); setError('')
    try {
      if (coach) {
        // El correo solo se manda si cambió: también es el de su cuenta.
        await api('/api/actualizar-coach', 'PATCH', { id: coach.id, nombre, color: form.color, ...(email !== coach.email && { email }) })
      } else {
        await api('/api/crear-coach', 'POST', { nombre, email, password: form.password, color: form.color })
      }
      onCerrar(); onGuardada(); avisar(coach ? 'Cambios guardados.' : 'Coach creada.')
    } catch (e) { setError(e.message); setGuardando(false) }
  }

  return (
    <Hoja titulo={coach ? 'Editar coach' : 'Nueva coach'} onCerrar={onCerrar} error={error}
      pie={<Boton ancho disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar'}</Boton>}>
      <Campo titulo="Nombre completo" value={form.nombre} autoComplete="off" maxLength={100} onChange={e => poner('nombre', e.target.value)} />
      <Campo titulo="Correo" type="email" autoCapitalize="none" autoComplete="off" value={form.email} onChange={e => poner('email', e.target.value)} />
      {!coach && <Campo titulo="Contraseña inicial" type="password" autoComplete="new-password" value={form.password} onChange={e => poner('password', e.target.value)} />}
      <ElegirColor valor={form.color} onCambio={c => poner('color', c)} />
      {!coach && <p className="g">Entrará a la página con este correo y contraseña.</p>}
    </Hoja>
  )
}
