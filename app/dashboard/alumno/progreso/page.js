'use client'
import { useCallback, useEffect, useState } from 'react'
import { useAlumna } from '@/app/dashboard/_components/alumna/PanelAlumna'
import GraficoPeso from '@/app/dashboard/_components/alumna/GraficoPeso'
import Historial from '@/app/dashboard/_components/movil/Historial'
import { Boton, BotonIcono, Cabecera, Campo, Hoja, Icono } from '@/app/dashboard/_components/movil/ui'
import { MES_LARGO, aNumero, api, dec, fechaCorta, fechaLarga, hoyIso } from '@/app/dashboard/_components/movil/util'

export default function MiProgreso() {
  const { alumna, sesiones, avisar } = useAlumna()
  const [pesos, setPesos] = useState(null)
  const [hoja,  setHoja]  = useState(null)
  const [error, setError] = useState('')

  const cargar = useCallback(() => api(`/api/alumno/peso?alumno_id=${alumna.id}`).then(setPesos).catch(e => setError(e.message)), [alumna.id])
  useEffect(() => { cargar() }, [cargar])

  async function guardar(fecha, peso_kg, notas = null) {
    await api('/api/alumno/peso', 'POST', { alumno_id: alumna.id, fecha, peso_kg, notas })
    await cargar()
  }
  async function borrar(p) {
    try {
      await api(`/api/alumno/peso?id=${p.id}`, 'DELETE'); await cargar(); setHoja(null)
      avisar('Registro borrado.', () => guardar(p.fecha, +p.peso_kg, p.notas).catch(e => avisar(e.message)))
    } catch (e) { setError(e.message) }
  }

  const ultimo = pesos?.at(-1), cambio = ultimo ? +ultimo.peso_kg - +pesos[0].peso_kg : 0
  const cifras = [
    [sesiones.length, 'rutinas anotadas'],
    [sesiones[0] ? fechaCorta(sesiones[0].fecha) : '—', 'último entreno'],
    [new Set(sesiones.map(s => s.rutina_nombre)).size, 'rutinas distintas'],
  ]
  return (
    <>
      <Cabecera titulo={<>Mi <b>progreso</b></>}>
        <div className="cif" style={{ gridTemplateColumns: 'repeat(3,1fr)', border: 0, marginTop: 10, '--ink2': 'var(--hd2)', '--line': 'transparent' }}>
          {cifras.map(([b, t]) => <div key={t} style={{ padding: 0, border: 0 }}><b>{b}</b><span>{t}</span></div>)}
        </div>
      </Cabecera>
      <div className="cuerpo p">
        <section className="sec">
          <h2 className="h3">Peso<button type="button" className="lk" onClick={() => { setError(''); setHoja('nuevo') }}><Icono n="plus" s={18} />Registrar</button></h2>
          {error && !hoja && <p className="err" role="alert">{error}</p>}
          {pesos && <>
            {ultimo && <div className="kc" style={{ marginBottom: 10 }}>{dec(ultimo.peso_kg)}<small> kg{pesos.length > 1 && `, ${cambio > 0 ? '+' : cambio < 0 ? '−' : ''}${dec(Math.abs(cambio))} desde ${MES_LARGO[pesos[0].fecha.slice(5, 7) - 1]}`}</small></div>}
            <GraficoPeso pesos={pesos} />
            {pesos.length > 0 && <button type="button" className="lk" style={{ margin: '4px 0 0' }} onClick={() => { setError(''); setHoja('todos') }}>Ver todos los registros</button>}
          </>}
        </section>
        <section className="sec">
          <h2 className="h3">Historial de rutinas</h2>
          <Historial sesiones={sesiones} />
        </section>
      </div>
      {hoja === 'nuevo' && <NuevoPeso onCerrar={() => setHoja(null)} onGuardar={async (f, k) => { await guardar(f, k); setHoja(null); avisar('Peso guardado.') }} />}
      {hoja === 'todos' && (
        <Hoja titulo="Mis registros de peso" onCerrar={() => setHoja(null)} error={error}>
          {[...pesos].reverse().map(p => (
            <div className="row" key={p.id}>
              <span className="m"><b>{dec(p.peso_kg)} kg</b><span>{fechaLarga(p.fecha)}{p.notas && `. ${p.notas}`}</span></span>
              <BotonIcono icono="trash" nombre={`Borrar el registro del ${fechaCorta(p.fecha)}`} onClick={() => borrar(p)} />
            </div>
          ))}
        </Hoja>
      )}
    </>
  )
}

function NuevoPeso({ onCerrar, onGuardar }) {
  const [peso,    setPeso]    = useState('')
  const [fecha,   setFecha]   = useState(hoyIso())
  const [error,   setError]   = useState('')
  const [ocupado, setOcupado] = useState(false)
  async function guardar() {
    const k = aNumero(peso)
    if (!(k >= 30 && k <= 300)) { setError('Escribe un peso entre 30 y 300 kilos.'); return }
    if (!fecha || fecha > hoyIso()) { setError('Revisa la fecha.'); return }
    setOcupado(true); setError('')
    try { await onGuardar(fecha, Math.round(k * 100) / 100) } catch (e) { setError(e.message); setOcupado(false) }
  }
  return (
    <Hoja titulo="Registrar peso" onCerrar={onCerrar} error={error} pie={<Boton ancho disabled={ocupado} onClick={guardar}>{ocupado ? 'Guardando…' : 'Guardar peso'}</Boton>}>
      <Campo titulo="Peso, en kilos" inputMode="decimal" placeholder="Ej: 65,2" maxLength={6} value={peso} onChange={e => setPeso(e.target.value)} style={{ fontSize: 24, fontWeight: 700 }} />
      <Campo titulo="Fecha" type="date" max={hoyIso()} value={fecha} onChange={e => setFecha(e.target.value)} />
    </Hoja>
  )
}
