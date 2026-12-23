'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Boton, Buscador, Cabecera, Campo, Cargando, Etiqueta, Hoja, Icono, Segmentos, Selector } from '@/app/dashboard/_components/movil/ui'
import { api, deIso, fechaCorta, hoyIso, iso, masDias, normalizar, ok, plural } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'

// Cada persona del equipo traspasa sus propias clases y alumnas (la administración también hace clases).
export default function Traspasos() {
  const router = useRouter()
  const { perfil, base, avisar, refrescarAvisos } = usePanel()
  const [datos,  setDatos]  = useState(null)
  const [hoja,   setHoja]   = useState(null) // 'dias' | 'siempre' | traspaso a cancelar
  const [error,  setError]  = useState('')
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(async () => {
    try {
      const [traspasos, coaches, alumnas] = await Promise.all([
        api(`/api/traspasos?coach_id=${perfil.id}`), api('/api/coaches'),
        createClient().from('alumnos').select('id, nombre').eq('coach_id', perfil.id).eq('activo', true).order('nombre').then(ok),
      ])
      setDatos({ traspasos, alumnas, coaches: coaches.filter(c => c.id !== perfil.id && c.activo !== false) }); setError('')
    } catch (e) { setError(e.message) }
  }, [perfil.id])
  useEffect(() => { cargar() }, [cargar])

  async function cancelar() {
    setOcupado(true)
    try { await api(`/api/traspasos?id=${hoja.id}`, 'DELETE'); setHoja(null); await cargar(); avisar('Traspaso cancelado.') }
    catch (e) { setError(e.message) }
    setOcupado(false)
  }

  const hoy = hoyIso()
  const vigentes = (datos?.traspasos || []).filter(t => t.fecha_hasta >= hoy), pasados = (datos?.traspasos || []).filter(t => t.fecha_hasta < hoy)
  const texto = t => t.coach_origen_id === perfil.id ? `A ${t.destino?.nombre || '—'}` : `De ${t.origen?.nombre || '—'} a mí`
  const fila = t => (
    <div className="row" key={t.id}>
      <span className="m"><b>{texto(t)}</b>
        <span>{fechaCorta(t.fecha_desde)} al {fechaCorta(t.fecha_hasta)}. {t.alumno?.nombre || 'Todas sus alumnas'}{t.motivo && `. ${t.motivo}`}</span></span>
      {t.fecha_hasta >= hoy ? <>
        {t.fecha_desde <= hoy && <Etiqueta tipo="ok">Hoy</Etiqueta>}
        <button type="button" className="lk" style={{ margin: 0 }} onClick={() => { setError(''); setHoja(t) }}>Cancelar</button>
      </> : <Etiqueta>Terminado</Etiqueta>}
    </div>
  )

  return (
    <>
      <Cabecera titulo={<b>Traspasos</b>} sub="Pasar mis clases o alumnas a otra coach" volver={() => router.push(`${base}/mas`)} />
      <div className="cuerpo p">
        {error && !hoja && <p className="err" role="alert" style={{ marginTop: 16 }}>{error}</p>}
        {!datos ? !error && <Cargando /> : <>
          <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
            <Boton ancho onClick={() => setHoja('dias')}><Icono n="clock" s={20} />Traspasar clases por unos días</Boton>
            <Boton tipo="sec_" ancho onClick={() => setHoja('siempre')}><Icono n="swap" s={20} />Cambiar de coach para siempre</Boton>
          </div>
          <section className="sec"><h2 className="h3">Programados</h2>
            {vigentes.length ? vigentes.map(fila) : <p className="g">No hay traspasos por ahora.</p>}</section>
          {pasados.length > 0 && <section className="sec"><h2 className="h3">Anteriores</h2>{pasados.map(fila)}</section>}
        </>}
      </div>
      {(hoja === 'dias' || hoja === 'siempre') && (
        <HojaTraspaso siempre={hoja === 'siempre'} datos={datos} perfil={perfil} onCerrar={() => setHoja(null)} onListo={t => { setHoja(null); cargar(); refrescarAvisos(); avisar(t) }} />
      )}
      {hoja?.id && (
        <Hoja titulo="¿Cancelar este traspaso?" onCerrar={() => setHoja(null)} error={error}
          pie={<div className="dos">
            <Boton tipo="sec_" onClick={() => setHoja(null)}>No, dejarlo</Boton>
            <Boton tipo="pel" disabled={ocupado} onClick={cancelar}>Sí, cancelar</Boton>
          </div>}>
          <p>{texto(hoja)}, del {fechaCorta(hoja.fecha_desde)} al {fechaCorta(hoja.fecha_hasta)}. Las clases vuelven a su coach de siempre.</p>
        </Hoja>
      )}
    </>
  )
}

function HojaTraspaso({ siempre, datos, perfil, onCerrar, onListo }) {
  const hoy = hoyIso()
  const [form,      setForm]      = useState({ coach: '', desde: hoy, hasta: iso(masDias(deIso(hoy), 7)), cuales: 'todas', motivo: '' })
  const [elegidas,  setElegidas]  = useState([])
  const [busqueda,  setBusqueda]  = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error,     setError]     = useState('')
  const poner = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const elegir = siempre || form.cuales === 'elegir'

  async function guardar() {
    if (!form.coach) { setError('Elige a qué coach.'); return }
    if (elegir && !elegidas.length) { setError('Elige al menos una alumna.'); return }
    if (!siempre && (!form.desde || !form.hasta || form.hasta < form.desde)) { setError('La fecha de término debe ser igual o posterior al inicio.'); return }
    setGuardando(true); setError('')
    try {
      if (siempre) {
        await api('/api/traspasos/alumnos', 'POST', { alumno_ids: elegidas, coach_nuevo_id: form.coach })
        onListo(`${plural(elegidas.length, 'alumna traspasada', 'alumnas traspasadas')} a ${datos.coaches.find(c => c.id === form.coach).nombre}.`)
      } else {
        await api('/api/traspasos', 'POST', {
          coach_origen_id: perfil.id, coach_destino_id: form.coach, fecha_desde: form.desde, fecha_hasta: form.hasta,
          motivo: form.motivo.trim() || null, alumno_ids: elegir ? elegidas : [],
        })
        onListo('Traspaso programado.')
      }
    } catch (e) { setError(e.message); setGuardando(false) }
  }

  return (
    <Hoja titulo={siempre ? 'Cambiar de coach' : 'Traspasar por unos días'} onCerrar={onCerrar} error={error}
      pie={<Boton ancho disabled={guardando} onClick={guardar}>{guardando ? 'Guardando…' : elegir && elegidas.length ? `Traspasar ${plural(elegidas.length, 'alumna')}` : 'Traspasar'}</Boton>}>
      <Selector titulo={siempre ? 'Nueva coach' : 'Traspasar a'} value={form.coach} onChange={e => poner('coach', e.target.value)}
        opciones={[['', 'Elegir coach'], ...datos.coaches.map(c => [c.id, c.nombre])]} />
      {!siempre && <>
        <div className="dos">
          <Campo titulo="Desde" type="date" value={form.desde} onChange={e => poner('desde', e.target.value)} />
          <Campo titulo="Hasta" type="date" value={form.hasta} onChange={e => poner('hasta', e.target.value)} />
        </div>
        <Campo titulo="Motivo (opcional)" placeholder="Ej: vacaciones" maxLength={300} value={form.motivo} onChange={e => poner('motivo', e.target.value)} />
        <Segmentos titulo="¿Qué clases?" valor={form.cuales} onCambio={v => poner('cuales', v)} opciones={[['todas', 'Todas'], ['elegir', 'Elegir alumnas']]} />
      </>}
      {elegir && <>
        {datos.alumnas.length > 6 && <Buscador valor={busqueda} onCambio={setBusqueda} texto="Buscar alumna" />}
        {datos.alumnas.length === 0 && <p className="g">No tienes alumnas activas asignadas.</p>}
        {datos.alumnas.filter(a => normalizar(a.nombre).includes(normalizar(busqueda))).map(a => {
          const on = elegidas.includes(a.id)
          return (
            <button key={a.id} type="button" role="checkbox" aria-checked={on} className="row" style={{ minHeight: 52 }}
              onClick={() => setElegidas(l => on ? l.filter(x => x !== a.id) : [...l, a.id])}>
              <span className={`num ${on ? 'd' : ''}`}>{on && <Icono n="check" s={18} />}</span><span className="m"><b>{a.nombre}</b></span>
            </button>
          )
        })}
      </>}
    </Hoja>
  )
}
