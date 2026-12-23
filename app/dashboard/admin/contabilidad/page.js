'use client'
import { useCallback, useEffect, useState } from 'react'
import { Avatar, Buscador, Cabecera, Cargando, Fila, Vacio } from '@/app/dashboard/_components/movil/ui'
import HojaPago, { EtiquetaPago } from '@/app/dashboard/_components/movil/HojaPago'
import { api, fechaCorta, normalizar } from '@/app/dashboard/_components/movil/util'

// Orden de urgencia: primero las que necesitan atención.
const ESTADOS = [['vencido', 'Vencidas'], ['sin_registro', 'Sin pago'], ['por_vencer', 'Por vencer'], ['al_dia', 'Al día']]
const ORDEN = ESTADOS.map(e => e[0])

export default function Pagos() {
  const [alumnas,  setAlumnas]  = useState(null)
  const [error,    setError]    = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtro,   setFiltro]   = useState(null)
  const [abierta,  setAbierta]  = useState(null)

  const cargar = useCallback(() =>
    api('/api/admin/pagos').then(d => { setAlumnas(d.alumnas || []); setError('') }).catch(e => setError(e.message)), [])
  useEffect(() => { cargar() }, [cargar])

  const lista = (alumnas || [])
    .filter(a => (!filtro || a.estado === filtro) && normalizar(a.nombre).includes(normalizar(busqueda)))
    .sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado) || a.nombre.localeCompare(b.nombre))

  return (
    <>
      <Cabecera titulo={<b>Pagos</b>}>
        <div className="cuatro" style={{ marginTop: 8 }}>
          {ESTADOS.map(([k, t]) => (
            <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(filtro === k ? null : k)}>
              <b>{alumnas ? alumnas.filter(a => a.estado === k).length : '–'}</b>{t}
            </button>
          ))}
        </div>
      </Cabecera>
      <div className="cuerpo p" style={{ paddingTop: 14 }}>
        <Buscador valor={busqueda} onCambio={setBusqueda} texto="Buscar alumna" />
        {error && <p className="err" role="alert" style={{ marginTop: 14 }}>{error}</p>}
        {!alumnas ? !error && <Cargando /> : lista.length === 0
          ? <Vacio titulo="Ninguna alumna aquí"><p>{filtro ? 'Toca de nuevo el estado para ver todas.' : 'Prueba con otro nombre.'}</p></Vacio>
          : <div style={{ marginTop: 4 }}>
              {lista.map(a => (
                <Fila key={a.id} avatar={<Avatar nombre={a.nombre} />} titulo={a.nombre} onClick={() => setAbierta(a)}
                  detalle={a.pago ? `${a.estado === 'vencido' ? 'Venció' : 'Vence'} el ${fechaCorta(a.pago.fecha_vencimiento)}` : 'Nunca ha pagado'}
                  fin={<EtiquetaPago estado={a.estado} />} />
              ))}
            </div>}
      </div>
      {abierta && <HojaPago alumna={abierta} onCerrar={() => setAbierta(null)} onCambio={cargar} />}
    </>
  )
}
