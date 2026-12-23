'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MOMENTOS } from '@/lib/alimentos'
import { useAlumna } from '@/app/dashboard/_components/alumna/PanelAlumna'
import { sumar, textoMeta } from '@/app/dashboard/_components/alumna/comidas'
import CerrarSesion from '@/app/dashboard/_components/movil/CerrarSesion'
import { leerBorrador } from '@/app/dashboard/_components/movil/borradorRutina'
import { Boton, Cabecera, Etiqueta, Icono } from '@/app/dashboard/_components/movil/ui'
import {
  DIA_LARGO, api, clasesDelDia, deIso, fechaLarga, hoyIso, iso, lunesDe, masDias, mayus, mil, planTexto, primerNombre, tipoTexto, esPersonalizado,
} from '@/app/dashboard/_components/movil/util'

const CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export default function HoyAlumna() {
  const router = useRouter()
  const { alumna, horarios, excepciones, asistencias, sesiones } = useAlumna()
  const hoy = hoyIso(), lunes = lunesDe(deIso(hoy))
  const [comida, setComida] = useState(null) // { lista, dieta }
  const [error,  setError]  = useState('')

  useEffect(() => {
    Promise.all([api(`/api/alumno/comidas?fecha=${hoy}`), api('/api/alumno/dieta')])
      .then(([lista, dieta]) => setComida({ lista, dieta })).catch(e => setError(e.message))
  }, [hoy])

  const clase  = clasesDelDia({ horarios, excepciones }, hoy)[0]
  const sesion = sesiones.find(s => s.fecha === hoy)
  const [borrador] = useState(() => leerBorrador(alumna.id, hoy))
  const rutina = borrador || (sesion && { rutina: { nombre: sesion.rutina_nombre }, ejercicios: sesion.ejercicios.map(e => ({ series: e.series.map(() => ({ hecha: true })) })) })
  const series = rutina ? rutina.ejercicios.flatMap(e => e.series) : []
  const hechas = series.filter(s => s.hecha).length
  const total  = comida && sumar(comida.lista)
  const siguiente = comida && (MOMENTOS.find(([k]) => !comida.lista.some(c => c.momento === k)) || MOMENTOS.at(-1))[0]
  const iniciales = alumna.nombre.split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <>
      <Cabecera titulo={<>Hola, <b>{primerNombre(alumna.nombre)}</b></>}
        sub={clase ? `Hoy entrenas a las ${clase.hora}${clase.coach ? ` con ${primerNombre(clase.coach.nombre)}` : ''}` : 'Hoy no tienes clase'}
        accion={<><CerrarSesion /><Link href="/dashboard/alumno/perfil" className="av" style={{ background: '#210a1a', color: '#fff', width: 44, height: 44 }} aria-label="Mi perfil">{iniciales}</Link></>}>
        <div style={{ marginTop: 20 }}>
          {rutina && <>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
              <b style={{ fontSize: 19 }}>{rutina.rutina.nombre || 'Rutina nueva'}</b><span style={{ flex: 'none' }}>{hechas} de {series.length} series</span>
            </div>
            <div className="barra" role="img" aria-label={`${hechas} de ${series.length} series listas`}>
              {rutina.ejercicios.map((e, i) => <span key={i}>{e.series.map((s, j) => <i key={j} className={s.hecha ? 'd' : ''} />)}</span>)}
            </div>
          </>}
          <Boton tipo="ink" ancho onClick={() => router.push('/dashboard/alumno/rutina')}>
            {!rutina ? <><Icono n="plus" s={20} />Anotar mi rutina de hoy</> : hechas === series.length ? 'Ver mi rutina' : hechas ? 'Seguir mi rutina' : 'Empezar mi rutina'}
          </Boton>
        </div>
      </Cabecera>
      <div className="cuerpo p">
        <section className="sec">
          <h2 className="h3">Comida de hoy<Link className="lk" href="/dashboard/alumno/comida">Ver todo</Link></h2>
          {error && <p className="err" role="alert">{error}</p>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 72 }}>
            {total && <>
              <div style={{ flex: 1 }}>
                <div className="kc">{mil(total.kcal)}<small> kcal</small></div>
                <p className="g" style={{ marginTop: 4 }}>{textoMeta(total.kcal, comida.dieta?.meta_kcal)}</p>
              </div>
              <Link className="mas" style={{ width: 56, height: 56, borderRadius: 28 }} href={`/dashboard/alumno/comida?agregar=${siguiente}`} aria-label="Agregar comida"><Icono n="plus" s={26} /></Link>
            </>}
          </div>
        </section>
        <section className="sec">
          <h2 className="h3">Mi semana<Link className="lk" href="/dashboard/alumno/clases">Ver clases</Link></h2>
          <div className="dias">
            {[0, 1, 2, 3, 4, 5].map(i => {
              const d = masDias(lunes, i), f = iso(d), c = clasesDelDia({ horarios, excepciones }, f)[0]
              const a = c && asistencias.find(x => x.alumno_horario_id === c.id && [f, c.fechaOriginal].includes(x.fecha))
              const estado = a ? (a.asistio ? ', asististe' : ', faltaste') : ''
              return (
                <button type="button" key={f} onClick={() => router.push(`/dashboard/alumno/clases?dia=${f}`)}
                  aria-label={`${mayus(DIA_LARGO[d.getDay()])} ${d.getDate()}${c ? `, clase a las ${c.hora}${estado}` : ', sin clase'}`}
                  style={f === hoy ? { background: 'var(--muro)', color: '#210a1a' } : { background: 'var(--sup)' }}>
                  {CORTO[d.getDay()]}<b>{d.getDate()}</b>
                  <span style={{ minHeight: 18 }}>{a ? <Icono n={a.asistio ? 'check' : 'x'} s={16} /> : c?.hora}</span>
                </button>
              )
            })}
          </div>
        </section>
        <section className="sec">
          <h2 className="h3">Mi plan{alumna.activo ? <Etiqueta tipo="ok" icono="check">Activo</Etiqueta> : <Etiqueta>Inactivo</Etiqueta>}</h2>
          <div className="dl">
            <div><span>Tipo</span><b>{tipoTexto(esPersonalizado(alumna) ? 'personalizado' : '')}</b></div>
            <div><span>Frecuencia</span><b>{planTexto(alumna.plan)}</b></div>
            <div><span>Coach</span><b>{alumna.coach?.nombre || 'Por asignar'}</b></div>
            <div><span>Alumna desde</span><b>{fechaLarga(alumna.created_at)}</b></div>
          </div>
        </section>
      </div>
    </>
  )
}
