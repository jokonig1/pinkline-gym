'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MarcoSuelto } from '@/app/dashboard/_components/movil/Marco'
import { Boton, Cabecera, Campo } from '@/app/dashboard/_components/movil/ui'
import { api, primerNombre } from '@/app/dashboard/_components/movil/util'

/** Pública: una alumna pide entrar a la app. La administración acepta desde su panel. */
export default function PedirAcceso() {
  const router = useRouter()
  const [f,       setF]       = useState({ nombre: '', email: '', telefono: '', password: '', sitio: '' })
  const [ver,     setVer]     = useState(false)
  const [error,   setError]   = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [enviada, setEnviada] = useState(false)
  const campo = (k, titulo, extra) => <Campo titulo={titulo} value={f[k]} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} {...extra} />

  async function enviar(e) {
    e.preventDefault()
    if (!/\S+\s+\S+/.test(f.nombre.trim())) { setError('Escribe tu nombre y apellido.'); return }
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) { setError('Escribe un correo válido: con él vas a entrar.'); return }
    if (f.telefono.replace(/\D/g, '').length < 8) { setError('Escribe tu WhatsApp completo.'); return }
    if (f.password.length < 8) { setError('La contraseña necesita al menos 8 caracteres.'); return }
    setOcupado(true); setError('')
    try { await api('/api/solicitar-acceso', 'POST', f); setEnviada(true); window.scrollTo(0, 0) }
    catch (err) { setError(err.message); setOcupado(false) }
  }

  if (enviada) return (
    <MarcoSuelto>
      <Cabecera titulo={<>Solicitud <b>enviada</b></>} />
      <div className="cuerpo p" style={{ paddingTop: 24 }}>
        <p style={{ fontSize: 18, marginBottom: 22 }} role="status">Listo, {primerNombre(f.nombre.trim())}. La administración revisará tu solicitud y te avisará cuando esté aceptada.</p>
        <p style={{ marginBottom: 22, overflowWrap: 'anywhere' }}>Vas a entrar con <b>{f.email.trim()}</b> y la contraseña que acabas de crear. Si ya habías pedido acceso antes, vale la contraseña de la primera vez.</p>
        <Boton tipo="sec_" ancho onClick={() => router.push('/')}>Volver a la página</Boton>
      </div>
    </MarcoSuelto>
  )
  return (
    <MarcoSuelto>
      <Cabecera titulo={<>Pedir <b>acceso</b></>} sub="Solo para alumnas de Pinkline" volver={() => router.push('/login')} />
      <form className="cuerpo p" style={{ paddingTop: 22 }} onSubmit={enviar} noValidate>
        {error && <p className="err" role="alert">{error}</p>}
        {campo('nombre', 'Nombre y apellido', { autoComplete: 'name', maxLength: 120 })}
        {campo('email', 'Correo', { type: 'email', autoComplete: 'email', autoCapitalize: 'none', maxLength: 200 })}
        {campo('telefono', 'WhatsApp', { type: 'tel', autoComplete: 'tel', placeholder: '+56 9', maxLength: 30 })}
        {campo('password', 'Crea tu contraseña', { type: ver ? 'text' : 'password', autoComplete: 'new-password', maxLength: 72 })}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
          <span className="g">Mínimo 8 caracteres.</span>
          <button type="button" className="lk" onClick={() => setVer(!ver)}>{ver ? 'Ocultar' : 'Mostrar'} contraseña</button>
        </div>
        <div style={{ position: 'absolute', left: -9999 }} aria-hidden="true">{campo('sitio', 'No llenar', { tabIndex: -1, autoComplete: 'off' })}</div>
        <Boton type="submit" ancho disabled={ocupado}>{ocupado ? 'Enviando…' : 'Enviar solicitud'}</Boton>
        <p className="g" style={{ marginTop: 14 }}>Usamos estos datos solo para darte acceso. Tus datos de salud y tu objetivo te los pedimos después, cuando ya puedas entrar. Al enviar aceptas los términos de uso y la política de privacidad.</p>
        <p style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}><a className="lk" style={{ margin: 0 }} href="/privacidad">Política de privacidad</a><a className="lk" style={{ margin: 0 }} href="/terminos">Términos de uso</a></p>
      </form>
    </MarcoSuelto>
  )
}
