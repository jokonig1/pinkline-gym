'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/app/providers'
import { useAlumna } from '@/app/dashboard/_components/alumna/PanelAlumna'
import CerrarSesion from '@/app/dashboard/_components/movil/CerrarSesion'
import { Avatar, Boton, Cabecera, Campo, Etiqueta, Fila, Hoja } from '@/app/dashboard/_components/movil/ui'
import { aNumero, api, dec, edad, fechaLarga, hoyIso, planTexto } from '@/app/dashboard/_components/movil/util'

const Dato = ({ t, v, ancho }) => <div className={ancho ? 'a' : undefined}><span>{t}</span><b>{v || '—'}</b></div>

export default function MiPerfil() {
  const router = useRouter()
  const { theme, toggle } = useTheme()
  const { alumna: a, setAlumna, avisar } = useAlumna()
  const [peso, setPeso] = useState(null)
  const [hoja, setHoja] = useState(null)

  useEffect(() => { api(`/api/alumno/peso?alumno_id=${a.id}`).then(l => setPeso(l.at(-1)?.peso_kg ?? null)).catch(() => {}) }, [a.id])

  return (
    <>
      <Cabecera titulo={<>Mi <b>perfil</b></>} volver={() => router.push('/dashboard/alumno')} />
      <div className="cuerpo p">
        <div className="row" style={{ marginTop: 8 }}>
          <Avatar nombre={a.nombre} />
          <span className="m"><b>{a.nombre}</b><span>{a.email}</span></span>
          {a.activo ? <Etiqueta tipo="ok" icono="check">Activa</Etiqueta> : <Etiqueta>Inactiva</Etiqueta>}
        </div>
        <section className="sec">
          <h2 className="h3">Mis datos<button type="button" className="lk" onClick={() => setHoja('datos')}>Editar</button></h2>
          <div className="dl">
            <Dato t="Edad" v={a.fecha_nacimiento && `${edad(a.fecha_nacimiento)} años`} />
            <Dato t="Teléfono" v={a.telefono} />
            <Dato t="Altura" v={a.altura_cm && `${a.altura_cm} cm`} />
            <Dato t="Peso actual" v={peso && `${dec(peso)} kg`} />
            <Dato t="Objetivo" v={a.objetivos} ancho />
            <Dato t="Salud" v={a.restricciones_medicas || 'Nada que informar'} ancho />
          </div>
        </section>
        <section className="sec">
          <h2 className="h3">En el gimnasio</h2>
          <div className="dl">
            <Dato t="Plan" v={planTexto(a.plan)} />
            <Dato t="Coach" v={a.coach?.nombre || 'Por asignar'} />
            <Dato t="Alumna desde" v={fechaLarga(a.created_at)} />
            {a.rut && <Dato t="RUT" v={a.rut} />}
          </div>
          <p className="g" style={{ marginTop: 12 }}>Para corregir tu nombre, correo, teléfono o plan, avísale a la administración.</p>
        </section>
        <section className="sec">
          <Fila icono="key" titulo="Cambiar contraseña" onClick={() => setHoja('clave')} />
          <Fila icono="moon" titulo="Modo oscuro" role="switch" aria-checked={theme === 'dark'} onClick={toggle}
            fin={<span className="g">{theme === 'dark' ? 'Activado' : 'Desactivado'}</span>} />
          <Fila icono="list" titulo="Ver el tutorial" onClick={() => router.push('/dashboard/alumno/tutorial')} />
          <Fila icono="web" titulo="Ver la página web" onClick={() => router.push('/?web=1')} />
          <CerrarSesion como="fila" />
        </section>
      </div>
      {hoja === 'datos' && <EditarDatos alumna={a} onCerrar={() => setHoja(null)} onGuardado={d => { setAlumna(x => ({ ...x, ...d })); setHoja(null); avisar('Datos guardados.') }} />}
      {hoja === 'clave' && <CambiarClave email={a.email} onCerrar={() => setHoja(null)} onListo={() => { setHoja(null); avisar('Contraseña cambiada.') }} />}
    </>
  )
}

function EditarDatos({ alumna: a, onCerrar, onGuardado }) {
  const [form,    setForm]    = useState({ nacimiento: a.fecha_nacimiento || '', altura: String(a.altura_cm || ''), salud: a.restricciones_medicas || '', meta: a.objetivos || '' })
  const [error,   setError]   = useState('')
  const [ocupado, setOcupado] = useState(false)
  const campo = (k, titulo, extra) => <Campo titulo={titulo} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} {...extra} />

  async function guardar() {
    const altura = aNumero(form.altura), anios = form.nacimiento ? edad(form.nacimiento) : 0
    if (!(anios >= 10 && anios <= 100)) { setError('Revisa tu fecha de nacimiento.'); return }
    if (!(Number.isInteger(altura) && altura >= 100 && altura <= 220)) { setError('Escribe tu altura en centímetros, por ejemplo 165.'); return }
    if (!form.meta.trim()) { setError('Cuéntanos tu objetivo.'); return }
    setOcupado(true); setError('')
    try {
      onGuardado(await api('/api/alumno/datos', 'POST', {
        fecha_nacimiento: form.nacimiento, altura_cm: altura, restricciones_medicas: form.salud.trim() || null, objetivos: form.meta, consentimiento: true,
      }))
    } catch (e) { setError(e.message); setOcupado(false) }
  }
  return (
    <Hoja titulo="Editar mis datos" onCerrar={onCerrar} error={error} pie={<Boton ancho disabled={ocupado} onClick={guardar}>{ocupado ? 'Guardando…' : 'Guardar cambios'}</Boton>}>
      <div className="dos">
        {campo('nacimiento', 'Nacimiento', { type: 'date', max: hoyIso() })}
        {campo('altura', 'Altura, en cm', { inputMode: 'numeric', maxLength: 3 })}
      </div>
      {campo('meta', 'Mi objetivo', { area: true, maxLength: 1000 })}
      {campo('salud', 'Lesiones o enfermedades', { area: true, maxLength: 1000, placeholder: 'Nada que informar' })}
      <p className="g">Al guardar, aceptas que la administración y tu coach vean tus datos de salud para adaptar tu entrenamiento. Tu peso se registra en Progreso.</p>
    </Hoja>
  )
}

function CambiarClave({ email, onCerrar, onListo }) {
  const [f,       setF]       = useState({ actual: '', nueva: '', repite: '' })
  const [ver,     setVer]     = useState(false)
  const [error,   setError]   = useState('')
  const [ocupado, setOcupado] = useState(false)
  const campo = (k, titulo, autoComplete) => (
    <Campo titulo={titulo} type={ver ? 'text' : 'password'} autoComplete={autoComplete} value={f[k]} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} />
  )
  async function guardar() {
    if (f.nueva.length < 8) { setError('La nueva contraseña necesita al menos 8 caracteres.'); return }
    if (f.nueva !== f.repite) { setError('Las contraseñas nuevas no coinciden.'); return }
    if (f.nueva === f.actual) { setError('La nueva debe ser distinta de la actual.'); return }
    setOcupado(true); setError('')
    const { auth } = createClient()
    const { error: e1 } = await auth.signInWithPassword({ email, password: f.actual })
    if (e1) { setError(e1.name === 'AuthRetryableFetchError' ? 'Sin conexión. Intenta de nuevo.' : 'La contraseña actual no es correcta.'); setOcupado(false); return }
    const { error: e2 } = await auth.updateUser({ password: f.nueva })
    if (e2) { setError('No pudimos cambiarla. Prueba con otra contraseña.'); setOcupado(false); return }
    onListo()
  }
  return (
    <Hoja titulo="Cambiar contraseña" onCerrar={onCerrar} error={error} pie={<Boton ancho disabled={ocupado} onClick={guardar}>Cambiar contraseña</Boton>}>
      {campo('actual', 'Contraseña actual', 'current-password')}
      {campo('nueva', 'Nueva contraseña', 'new-password')}
      {campo('repite', 'Repite la nueva', 'new-password')}
      <button type="button" className="lk" style={{ margin: 0 }} onClick={() => setVer(!ver)}>{ver ? 'Ocultar' : 'Mostrar'} contraseñas</button>
    </Hoja>
  )
}
