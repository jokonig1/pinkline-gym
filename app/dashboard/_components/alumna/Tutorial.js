'use client'
import { useEffect, useRef, useState } from 'react'
import CerrarSesion from '../movil/CerrarSesion'
import { Boton, BotonIcono } from '../movil/ui'

const DISCOS = [[1, 1, 1], [1, 1, 0, 0], [0, 0, 0]]
const SEMANA = [['Lun', 4, '18:00'], ['Mar', 5], ['Mié', 6, '18:00'], ['Jue', 7], ['Vie', 8, '18:00'], ['Sáb', 9]]

const PANTALLAS = [
  {
    titulo: <>Anota tu <b>rutina</b></>, texto: 'Marca cada serie con sus kilos y repeticiones. La barra se va cargando con tus discos.',
    dibujo: <>
      <p style={{ fontSize: 19, fontWeight: 700, marginBottom: 10 }}>Glúteo y pierna</p>
      <div className="barra">{DISCOS.map((e, i) => <span key={i}>{e.map((d, j) => <i key={j} className={d ? 'd n' : ''} />)}</span>)}</div>
      <p style={{ marginTop: 6 }}>5 de 10 series</p>
    </>,
  },
  {
    titulo: <>Cuenta tu <b>comida</b></>, texto: 'Anota la dieta que sigues, agrega lo que comes y mira cuánto llevas de tu meta del día.',
    dibujo: <>
      <div className="kc">1.120<small> kcal</small></div>
      <div className="via"><i style={{ width: '22%' }} /><i style={{ width: '34%' }} /><i style={{ width: '8%' }} /></div>
      <p>Quedan 630 de tu meta de 1.750</p>
    </>,
  },
  {
    titulo: <>Mira tu <b>progreso</b></>, texto: 'Registra tu peso cuando quieras y revisa todas las rutinas que has hecho.',
    dibujo: (
      <svg viewBox="0 0 320 130" style={{ width: '100%', height: 'auto' }}>
        <path d="M0 20H320M0 110H320" stroke="#ffffff90" strokeWidth="2" />
        <polyline points="10,95 70,84 130,88 190,60 250,52 306,30" fill="none" stroke="#210a1a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="306" cy="30" r="9" fill="#e2005c" stroke="#fff" strokeWidth="3" />
      </svg>
    ),
  },
  {
    titulo: <>Revisa tus <b>clases</b></>, texto: 'Tus días, tu hora y tu coach. Si necesitas cambiar una clase, escríbele.',
    dibujo: (
      <div className="dias">{SEMANA.map(([d, n, h]) => (
        <button type="button" key={d} style={{ background: h ? '#210a1a' : '#ffffff70', color: h ? '#fff' : '#210a1a' }}>{d}<b>{n}</b><span style={{ minHeight: 18 }}>{h}</span></button>
      ))}</div>
    ),
  },
]

/** Mini tutorial de cuatro pantallas. Se ve al entrar por primera vez y desde Mi perfil. */
export default function Tutorial({ onListo }) {
  const [i, setI] = useState(0)
  const titulo = useRef(null)
  useEffect(() => { titulo.current?.focus({ preventScroll: true }) }, [i])
  const p = PANTALLAS[i], ultima = i === PANTALLAS.length - 1

  return (
    <>
      <div className="hd" style={{ minHeight: '52dvh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', minHeight: 44, width: '100%' }}>
          <CerrarSesion como="texto" />
          {!ultima && <button type="button" style={{ minHeight: 44, fontWeight: 600, padding: '0 4px' }} onClick={onListo}>Saltar</button>}
        </div>
        <div inert aria-hidden="true" style={{ margin: 'auto', width: '100%' }}>{p.dibujo}</div>
      </div>
      <div className="cuerpo p" style={{ paddingTop: 26 }}>
        <h1 ref={titulo} tabIndex={-1} className="grande">{p.titulo}</h1>
        <p style={{ margin: '10px 0 22px', fontSize: 17, minHeight: 75 }}>{p.texto}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div role="img" aria-label={`Pantalla ${i + 1} de ${PANTALLAS.length}`} style={{ display: 'flex', gap: 6, flex: 1 }}>
            {PANTALLAS.map((_, j) => <i key={j} style={{ width: j === i ? 24 : 8, height: 8, borderRadius: 4, background: `var(${j === i ? '--marca' : '--line'})` }} />)}
          </div>
          {i > 0 && <BotonIcono icono="left" nombre="Anterior" onClick={() => setI(i - 1)} />}
          <Boton onClick={() => ultima ? onListo() : setI(i + 1)}>{ultima ? 'Empezar' : 'Siguiente'}</Boton>
        </div>
      </div>
    </>
  )
}
