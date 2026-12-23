'use client'
import { useEffect, useState } from 'react'
import { cargarCatalogo, getCatalogoActual, suscribirCatalogo } from '../ejerciciosCatalogo'
import { normalizar } from './util'

/** Nombre de ejercicio con sugerencias del catálogo compartido. */
export default function CampoEjercicio({ valor, onCambio, etiqueta }) {
  const [catalogo, setCatalogo] = useState(getCatalogoActual())
  const [abierto,  setAbierto]  = useState(false)

  useEffect(() => {
    cargarCatalogo().then(setCatalogo)
    return suscribirCatalogo(setCatalogo)
  }, [])

  const q = normalizar(valor.trim())
  const sugerencias = q ? catalogo.filter(e => normalizar(e.nombre).includes(q) && normalizar(e.nombre) !== q).slice(0, 5) : []

  return (
    <div onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false) }}>
      <input value={valor} aria-label={etiqueta} placeholder="Nombre del ejercicio" autoComplete="off" maxLength={200}
        onChange={e => { onCambio(e.target.value); setAbierto(true) }} />
      {abierto && sugerencias.length > 0 && (
        <div className="sug">
          {sugerencias.map(e => (
            <button key={e.id} type="button" onClick={() => { onCambio(e.nombre); setAbierto(false) }}>{e.nombre}</button>
          ))}
        </div>
      )}
    </div>
  )
}
