'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { MarcoSuelto } from '@/app/dashboard/_components/movil/Marco'
import { Boton, Cabecera, Campo, Cargando } from '@/app/dashboard/_components/movil/ui'
import { api, primerNombre } from '@/app/dashboard/_components/movil/util'

/** Pública: la alumna llega con su enlace personal (/bienvenida#token) y crea su contraseña. */
export default function Bienvenida() {
  const router = useRouter()
  const [token,   setToken]   = useState('')
  const [persona, setPersona] = useState(null)
  const [falla,   setFalla]   = useState('')
  const [f,       setF]       = useState({ clave: '', repite: '' })
  const [ver,     setVer]     = useState(false)
  const [error,   setError]   = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    const t = window.location.hash.slice(1)
    fetch('/api/bienvenida', { headers: { 'x-enlace': t } })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error); setToken(t); setPersona(d) })
      .catch(e => setFalla(e instanceof TypeError ? 'Sin conexión. Revisa tu internet y abre el enlace de nuevo.' : e.message))
  }, [])

  async function crear(e) {
    e.preventDefault()
    if (f.clave.length < 8) { setError('La contraseña necesita al menos 8 caracteres.'); return }
    if (f.clave !== f.repite) { setError('Las contraseñas no coinciden.'); return }
    setOcupado(true); setError('')
    try {
      const { email } = await api('/api/bienvenida', 'POST', { token, password: f.clave })
      const { error: e1 } = await createClient().auth.signInWithPassword({ email, password: f.clave })
      // La contraseña ya quedó creada: si falla el ingreso, puede entrar desde el login.
      router.replace(e1 ? '/login' : '/dashboard/alumno')
    } catch (err) { setError(err.message); setOcupado(false) }
  }

  const campo = (k, titulo) => (
    <Campo titulo={titulo} type={ver ? 'text' : 'password'} autoComplete="new-password" maxLength={72} value={f[k]} onChange={e => setF(x => ({ ...x, [k]: e.target.value }))} />
  )
  return (
    <MarcoSuelto>
      {falla ? <>
        <Cabecera titulo={<>Enlace <b>vencido</b></>} />
        <div className="cuerpo p" style={{ paddingTop: 24 }}>
          <p style={{ fontSize: 18, marginBottom: 22 }} role="alert">{falla}</p>
          <Boton tipo="sec_" ancho onClick={() => router.push('/login')}>Ya tengo contraseña</Boton>
        </div>
      </> : !persona ? <><Cabecera titulo={<b>Pinkline</b>} /><div className="cuerpo"><Cargando /></div></> : <>
        <Cabecera titulo={<>Hola, <b>{primerNombre(persona.nombre)}</b></>} sub="Crea tu contraseña para entrar" />
        <form className="cuerpo p" style={{ paddingTop: 22 }} onSubmit={crear} noValidate>
          {error && <p className="err" role="alert">{error}</p>}
          <p style={{ marginBottom: 16, overflowWrap: 'anywhere' }}>Vas a entrar con <b>{persona.email}</b></p>
          <input type="email" autoComplete="username" value={persona.email} readOnly hidden />
          {campo('clave', 'Contraseña')}
          {campo('repite', 'Repite la contraseña')}
          <p className="g">Mínimo 8 caracteres.</p>
          <button type="button" className="lk" style={{ margin: '0 0 10px' }} onClick={() => setVer(!ver)}>{ver ? 'Ocultar' : 'Mostrar'} contraseña</button>
          <p className="g" style={{ marginBottom: 14 }}>Al entrar aceptas los <a href="/terminos" target="_blank" style={{ textDecoration: 'underline' }}>términos de uso</a> y la <a href="/privacidad" target="_blank" style={{ textDecoration: 'underline' }}>política de privacidad</a>.</p>
          <Boton type="submit" ancho disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</Boton>
        </form>
      </>}
    </MarcoSuelto>
  )
}
