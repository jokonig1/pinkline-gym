'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { DIAS_POR_PLAN } from '@/lib/constants'
import {
  Avatar, Boton, BotonIcono, Buscador, Cabecera, Cargando, Chip, Etiqueta, Fila, Hoja, Icono, Segmentos, Selector, Vacio,
} from '@/app/dashboard/_components/movil/ui'
import FormAlumna from '@/app/dashboard/_components/movil/FormAlumna'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'
import { api, esPersonalizado, normalizar, ok, planTexto, plural, primerNombre } from '@/app/dashboard/_components/movil/util'

const SIN_FILTROS = { tipo: '', plan: '', coach: '' }

// Las coaches usan esta misma lista, solo con sus alumnas y sin crear fichas.
export default function Alumnas() {
  const router = useRouter()
  const { perfil, base: ruta, esCoach } = usePanel()
  const [alumnas,  setAlumnas]  = useState(null)
  const [conHora,  setConHora]  = useState(new Set())
  const [coaches,  setCoaches]  = useState([])
  const [error,    setError]    = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [ver,      setVer]      = useState(() => new URLSearchParams(window.location.search).get('ver') || 'activas')
  const [filtros,  setFiltros]  = useState(SIN_FILTROS)
  const [hoja,     setHoja]     = useState(() => new URLSearchParams(window.location.search).has('nueva') && !esCoach ? 'nueva' : null)

  const cargar = useCallback(async () => {
    const supabase = createClient()
    try {
      let fichas = supabase.from('alumnos').select('id, nombre, rut, email, plan, tipo_clase, activo, coach_id').order('nombre')
      if (esCoach) fichas = fichas.eq('coach_id', perfil.id)
      const [a, h, c] = await Promise.all([
        fichas.then(ok),
        supabase.from('alumno_horarios').select('alumno_id').eq('activo', true).is('fecha', null).then(ok),
        api('/api/coaches'),
      ])
      setAlumnas(a); setConHora(new Set(h.map(x => x.alumno_id))); setCoaches(c); setError('')
    } catch (e) { setError(e.message) }
  }, [esCoach, perfil.id])
  useEffect(() => { cargar() }, [cargar])

  const todas = alumnas || []
  const activas = todas.filter(a => a.activo)
  const sinHora = activas.filter(a => !conHora.has(a.id))
  const base = { activas, 'sin-horario': sinHora, inactivas: todas.filter(a => !a.activo) }[ver] || todas
  const q = normalizar(busqueda)
  const lista = base
    .filter(a => !q || normalizar(`${a.nombre} ${a.email} ${a.rut}`).includes(q))
    .filter(a => !filtros.tipo || (filtros.tipo === 'p') === esPersonalizado(a))
    .filter(a => !filtros.plan || a.plan === filtros.plan)
    .filter(a => !filtros.coach || (filtros.coach === 'no' ? !a.coach_id : a.coach_id === filtros.coach))
    .sort((a, b) => b.activo - a.activo)
  const n = Object.values(filtros).filter(Boolean).length
  const limpiar = () => { setFiltros(SIN_FILTROS); setBusqueda(''); setVer('todas'); setHoja(null) }

  return (
    <>
      <Cabecera titulo={<b>Alumnas</b>}
        sub={alumnas ? `${plural(activas.length, 'activa')}, ${plural(todas.length - activas.length, 'inactiva')}` : ' '}
        accion={!esCoach && <BotonIcono icono="plus" nombre="Nueva alumna" className="r" onClick={() => setHoja('nueva')} />} />
      <div className="cuerpo p" style={{ paddingTop: 14 }}>
        <Buscador valor={busqueda} onCambio={setBusqueda} texto="Nombre, RUT o correo" />
        <div className="x" style={{ marginTop: 10 }}>
          <Chip activo={n > 0} onClick={() => setHoja('filtros')}><Icono n="filter" s={18} />{n ? `Filtros (${n})` : 'Filtros'}</Chip>
          {[['activas', 'Activas'], ['sin-horario', `Sin horario (${sinHora.length})`], ['inactivas', 'Inactivas'], ['todas', 'Todas']].map(([k, t]) => (
            <Chip key={k} activo={ver === k} onClick={() => setVer(k)}>{t}</Chip>
          ))}
        </div>
        {error && <p className="err" role="alert" style={{ marginTop: 14 }}>{error}</p>}
        {!alumnas ? !error && <Cargando /> : lista.length === 0 ? (
          <Vacio titulo="Ninguna coincide">
            <p>Prueba con otro nombre o quita los filtros.</p>
            <Boton tipo="sec_" style={{ marginTop: 14 }} onClick={limpiar}>Quitar filtros</Boton>
          </Vacio>
        ) : (
          <div style={{ marginTop: 6 }}>
            {lista.map(a => (
              <Fila key={a.id} avatar={<Avatar nombre={a.nombre} />} titulo={a.nombre}
                detalle={[esPersonalizado(a) ? 'Personalizado' : 'Semi', planTexto(a.plan), !esCoach && primerNombre(coaches.find(c => c.id === a.coach_id)?.nombre)].filter(Boolean).join(' · ')}
                fin={!a.activo ? <Etiqueta>Inactiva</Etiqueta> : !conHora.has(a.id) ? <Etiqueta tipo="av_">Sin horario</Etiqueta> : null}
                onClick={() => router.push(`${ruta}/alumnos/${a.id}`)} />
            ))}
          </div>
        )}
      </div>

      {hoja === 'nueva' && (
        <FormAlumna coaches={coaches} onCerrar={() => setHoja(null)} onGuardada={a => router.push(`${ruta}/alumnos/${a.id}`)} />
      )}
      {hoja === 'filtros' && (
        <Hoja titulo="Filtrar alumnas" onCerrar={() => setHoja(null)}
          pie={<div className="dos">
            <Boton tipo="sec_" onClick={() => { setFiltros(SIN_FILTROS); setHoja(null) }}>Quitar filtros</Boton>
            <Boton onClick={() => setHoja(null)}>Ver {plural(lista.length, 'alumna')}</Boton>
          </div>}>
          <Segmentos titulo="Tipo de clase" valor={filtros.tipo} onCambio={tipo => setFiltros(f => ({ ...f, tipo }))}
            opciones={[['', 'Todas'], ['s', 'Semi'], ['p', 'Personal.']]} />
          <Selector titulo="Plan" value={filtros.plan} onChange={e => setFiltros(f => ({ ...f, plan: e.target.value }))}
            opciones={[['', 'Todos'], ...Object.keys(DIAS_POR_PLAN).map(p => [p, planTexto(p)]), ['Personalizado', 'Personalizado']]} />
          {!esCoach && <Selector titulo="Coach" value={filtros.coach} onChange={e => setFiltros(f => ({ ...f, coach: e.target.value }))}
            opciones={[['', 'Todas'], ['no', 'Sin coach'], ...coaches.map(c => [c.id, c.nombre])]} />}
        </Hoja>
      )}
    </>
  )
}
