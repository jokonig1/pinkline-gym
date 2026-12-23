'use client'
import { useEffect, useState } from 'react'
import { Boton, Campo, Etiqueta, Fila, Hoja, Segmentos, Vacio } from './ui'
import { api, conPuntos, fechaCorta, fechaLarga, hoyIso, pesos, plural, primerNombre, soloNumeros, sumarMeses } from './util'
import { usePanel } from './PanelMovil'

export const ESTADO_PAGO = {
  vencido:      ['Vencida',    'mal',  'x'],
  sin_registro: ['Sin pago',   'off',  null],
  por_vencer:   ['Por vencer', 'av_',  'clock'],
  al_dia:       ['Al día',     'ok',   'check'],
}

export function EtiquetaPago({ estado }) {
  const [texto, tipo, icono] = ESTADO_PAGO[estado]
  return <Etiqueta tipo={tipo} icono={icono}>{texto}</Etiqueta>
}

/** Registrar un pago y ver el historial. `alumna` viene de /api/admin/pagos ({ id, nombre, estado, pago }). */
export default function HojaPago({ alumna, inicio = 'pago', onCerrar, onCambio }) {
  const { avisar, refrescarAvisos } = usePanel()
  const [vista,     setVista]     = useState(inicio)
  const [pagos,     setPagos]     = useState(null)
  const [anular,    setAnular]    = useState(null)
  const [form,      setForm]      = useState({ meses: 1, monto: '', fecha: hoyIso(), notas: '' })
  const [guardando, setGuardando] = useState(false)
  const [error,     setError]     = useState('')
  const { pago, estado } = alumna
  const poner = (k, v) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    if (vista !== 'historial') return
    api(`/api/admin/pagos?alumno_id=${alumna.id}`).then(d => setPagos(d.pagos)).catch(e => setError(e.message))
  }, [vista, alumna.id])

  async function terminar(accion, texto) {
    setGuardando(true); setError('')
    try {
      await accion()
      onCerrar(); avisar(texto); onCambio?.(); refrescarAvisos()
    } catch (e) { setError(e.message); setGuardando(false) }
  }

  function registrar() {
    if (!form.fecha) { setError('Elige la fecha de pago.'); return }
    terminar(() => api('/api/admin/pagos', 'POST', {
      alumno_id: alumna.id, fecha_pago: form.fecha, meses_pagados: form.meses,
      monto: form.monto === '' ? null : Number(form.monto), notas: form.notas.trim() || null,
    }), form.monto === '' ? 'Pago registrado sin monto.' : `Pago de ${pesos(form.monto)} registrado.`)
  }

  if (vista === 'historial') return (
    <Hoja titulo={`Pagos de ${primerNombre(alumna.nombre)}`} onCerrar={onCerrar} error={error}
      pie={anular ? (
        <>
          <p style={{ marginBottom: 12 }}>¿Anular el pago del {fechaLarga(anular.fecha_pago)}? Se borra y no se puede deshacer.</p>
          <div className="dos">
            <Boton tipo="sec_" onClick={() => setAnular(null)}>No, dejarlo</Boton>
            <Boton tipo="pel" disabled={guardando}
              onClick={() => terminar(() => api(`/api/admin/pagos/${anular.id}`, 'DELETE'), 'Pago anulado.')}>Sí, anular</Boton>
          </div>
        </>
      ) : <Boton ancho onClick={() => { setError(''); setVista('pago') }}>Registrar pago</Boton>}>
      {!pagos ? <p className="g">{error ? '' : 'Cargando…'}</p>
        : pagos.length === 0 ? <Vacio titulo="Sin pagos"><p>Cuando registres uno, aparecerá aquí.</p></Vacio>
        : pagos.map(p => (
          <div className="row" key={p.id}>
            <span className="m">
              <b>{p.monto === null ? 'Sin monto' : pesos(p.monto)}</b>
              <span>{fechaLarga(p.fecha_pago)}, {plural(p.meses_pagados, 'mes', 'meses')}. Cubre hasta el {fechaLarga(p.fecha_vencimiento)}</span>
              {p.notas && <span>{p.notas}</span>}
            </span>
            {p.id === pago?.id && (
              <button type="button" className="lk" style={{ margin: 0 }} onClick={() => setAnular(p)}>Anular</button>
            )}
          </div>
        ))}
    </Hoja>
  )

  return (
    <Hoja titulo={alumna.nombre} onCerrar={onCerrar} error={error}
      pie={<Boton ancho disabled={guardando} onClick={registrar}>{guardando ? 'Guardando…' : 'Registrar pago'}</Boton>}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <span className="g">
          {pago ? `Último pago: ${fechaCorta(pago.fecha_pago)}. ${estado === 'vencido' ? 'Venció' : 'Vence'} el ${fechaCorta(pago.fecha_vencimiento)}`
            : 'Todavía no tiene pagos'}
        </span>
        <EtiquetaPago estado={estado} />
      </div>
      <Segmentos titulo="¿Cuántos meses paga?" valor={form.meses} onCambio={v => poner('meses', v)}
        opciones={[1, 2, 3, 4, 5, 6].map(n => [n, n])} />
      <Campo titulo="Monto" inputMode="numeric" placeholder="$0" style={{ fontSize: 24, fontWeight: 700 }}
        value={form.monto === '' ? '' : `$${conPuntos(form.monto)}`} onChange={e => poner('monto', soloNumeros(e.target.value))} />
      <Campo titulo="Fecha de pago" type="date" value={form.fecha} onChange={e => poner('fecha', e.target.value)} />
      <Campo titulo="Nota (opcional)" placeholder="Ej: transferencia" value={form.notas} maxLength={500}
        onChange={e => poner('notas', e.target.value)} />
      {form.fecha && <div className="caja">Quedará al día hasta el <b>{fechaLarga(sumarMeses(form.fecha, form.meses))}</b></div>}
      {pago && <Fila icono="list" titulo="Ver historial de pagos" onClick={() => { setError(''); setVista('historial') }} />}
    </Hoja>
  )
}
