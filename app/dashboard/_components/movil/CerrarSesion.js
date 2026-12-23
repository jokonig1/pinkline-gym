'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { borrarBorrador } from './borradorRutina'
import { olvidarCelular } from './push'
import { Boton, BotonIcono, Fila, Hoja } from './ui'

/** Cerrar sesión, con confirmación. `como`: 'icono' (encabezado), 'fila' (listas) o 'texto'. */
export default function CerrarSesion({ como = 'icono', className }) {
  const [abierta, setAbierta] = useState(false)
  const [error,   setError]   = useState('')
  const [ocupado, setOcupado] = useState(false)
  const abrir = () => { setError(''); setAbierta(true) }

  async function salir() {
    setOcupado(true); setError('')
    await olvidarCelular()
    const { error: e } = await createClient().auth.signOut({ scope: 'local' })
    if (e) { setError('No pudimos cerrar la sesión. Intenta de nuevo.'); setOcupado(false); return }
    borrarBorrador()
    // Carga completa: no queda nada de esta persona en memoria.
    window.location.replace('/login')
  }

  return (
    <>
      {como === 'icono' && <BotonIcono icono="out" nombre="Cerrar sesión" className={className} onClick={abrir} />}
      {como === 'fila' && <Fila icono="out" titulo="Cerrar sesión" flecha={false} onClick={abrir} />}
      {como === 'texto' && <button type="button" style={{ minHeight: 44, fontWeight: 600, padding: '0 4px' }} onClick={abrir}>Cerrar sesión</button>}
      {abierta && (
        <Hoja titulo="¿Cerrar sesión?" onCerrar={() => setAbierta(false)} error={error}
          pie={<div className="dos">
            <Boton tipo="sec_" onClick={() => setAbierta(false)}>Cancelar</Boton>
            <Boton disabled={ocupado} onClick={salir}>{ocupado ? 'Cerrando…' : 'Cerrar sesión'}</Boton>
          </div>}>
          <p>Para volver a entrar necesitarás tu correo y tu contraseña.</p>
        </Hoja>
      )}
    </>
  )
}
