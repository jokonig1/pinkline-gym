import { useState } from 'react'

/** Ejecuta una acción que guarda: bloquea el botón y muestra el error en la hoja. */
export function useGuardado() {
  const [ocupado, setOcupado] = useState(false)
  const [error,   setError]   = useState('')
  const guardar = async fn => {
    setOcupado(true); setError('')
    try { await fn() } catch (e) { setError(e.message); setOcupado(false) }
  }
  return { ocupado, error, setError, guardar }
}
