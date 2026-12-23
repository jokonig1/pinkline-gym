'use client'
import { useEffect, useState } from 'react'
import { Boton, BotonIcono, Hoja, Icono } from '@/app/dashboard/_components/movil/ui'
import { MES_LARGO, api, conPuntos, pesos, soloNumeros } from '@/app/dashboard/_components/movil/util'

const TIPOS = {
  fijos:     { titulo: 'Costos fijos',     url: '/api/admin/costos',           nota: 'Se repiten cada mes, como arriendo y sueldos.' },
  variables: { titulo: 'Costos variables', url: '/api/admin/costos-variables', nota: 'Gastos puntuales de este mes. No pasan al mes siguiente.' },
}

export default function HojaCostos({ tipo, onCerrar, onGuardado }) {
  const { titulo, url, nota } = TIPOS[tipo]
  const [hoy] = useState(() => new Date())
  const año = hoy.getFullYear(), mes = hoy.getMonth() + 1
  const [items,     setItems]     = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [error,     setError]     = useState('')

  useEffect(() => {
    api(`${url}?año=${año}&mes=${mes}`).then(d => setItems(d.items || [])).catch(e => setError(e.message))
  }, [url, año, mes])

  const cambiar = (i, c) => setItems(l => l.map((x, k) => k === i ? { ...x, ...c } : x))
  const total = (items || []).reduce((s, x) => s + (Number(x.monto) || 0), 0)

  async function guardar() {
    if (items.some(x => !x.nombre.trim())) { setError('Todos los costos necesitan un nombre.'); return }
    setGuardando(true); setError('')
    try {
      await api(url, 'POST', { año, mes, items: items.map(x => ({ nombre: x.nombre.trim(), monto: Number(x.monto) || 0 })) })
      onCerrar(); onGuardado(`${titulo} guardados.`)
    } catch (e) { setError(e.message); setGuardando(false) }
  }

  return (
    <Hoja titulo={`${titulo} de ${MES_LARGO[mes - 1]}`} onCerrar={onCerrar} error={error}
      pie={<Boton ancho disabled={guardando || !items || (tipo === 'fijos' && !items.length)} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar'}</Boton>}>
      <p className="g" style={{ marginBottom: 14 }}>{nota}</p>
      {!items ? !error && <p className="g">Cargando…</p> : <>
        {items.map((x, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 124px 44px', gap: 6, marginBottom: 8 }}>
            <input aria-label={`Nombre del costo ${i + 1}`} placeholder="Nombre" maxLength={100} value={x.nombre} onChange={e => cambiar(i, { nombre: e.target.value })} />
            <input aria-label={`Monto del costo ${i + 1}`} placeholder="$0" maxLength={12} inputMode="numeric" value={x.monto ? `$${conPuntos(x.monto)}` : ''}
              onChange={e => cambiar(i, { monto: soloNumeros(e.target.value) })} />
            <BotonIcono icono="x" nombre={`Quitar costo ${i + 1}`} onClick={() => setItems(l => l.filter((_, k) => k !== i))} />
          </div>
        ))}
        <button type="button" className="lk" style={{ margin: 0 }} onClick={() => setItems(l => [...l, { nombre: '', monto: '' }])}>
          <Icono n="plus" s={18} />Agregar costo
        </button>
        <div className="caja" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}><span>Total del mes</span><b>{pesos(total)}</b></div>
      </>}
    </Hoja>
  )
}
