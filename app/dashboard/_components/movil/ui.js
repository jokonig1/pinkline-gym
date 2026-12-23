'use client'
import { useEffect, useRef } from 'react'

// Piezas compartidas del panel para celular. Los estilos están en panel.css.

const TRAZOS = {
  home: 'M3 11l9-7 9 7v8a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 3.5a4 4 0 0 1 0 7M18 14.5a6 6 0 0 1 4 5.5v1',
  cal: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
  pay: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 10h20M6 15h4',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  pesa: 'M7 6v12M4 9v6M17 6v12M20 9v6M7 12h10',
  food: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5s1.5-6 3-6v11z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M5 12.5l5 5L19 7',
  x: 'M6 6l12 12M18 6L6 18',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  down: 'M5 9l7 7 7-7',
  up: 'M5 15l7-7 7 7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  swap: 'M4 8h15l-4-4M20 16H5l4 4',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  out: 'M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8M10 12h11M17 8l4 4-4 4',
  alert: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  filter: 'M4 6h16M7 12h10M10 18h4',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  web: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3.5 6 3.5 9s-.5 6-3.5 9c-3-3-3.5-6-3.5-9S9 6 12 3z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  key: 'M8 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM11 12l8-8M16 7l3 3'
}

export function Icono({ n, s = 22 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={n === 'more' ? 3.2 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRAZOS[n]} />
    </svg>
  )
}

export function Boton({ tipo = 'pri', ancho, className = '', ...props }) {
  return <button type="button" className={`btn ${tipo} ${ancho ? 'w' : ''} ${className}`} {...props} />
}

export function BotonIcono({ icono, nombre, s = 22, className = '', ...props }) {
  return (
    <button type="button" className={`ib ${className}`} aria-label={nombre} title={nombre} {...props}>
      <Icono n={icono} s={s} />
    </button>
  )
}

export function Cabecera({ titulo, largo, sub, volver, accion, children }) {
  return (
    <header className="hd">
      <div className="t">
        {volver && <BotonIcono icono="left" s={26} nombre="Volver" className="l" onClick={volver} />}
        <h1 className={largo ? 'largo' : undefined}>{titulo}</h1>
        {accion}
      </div>
      {sub && <p className="s">{sub}</p>}
      {children}
    </header>
  )
}

/** Hoja que sube desde abajo. Usa <dialog>: atrapa el foco y se cierra con Escape. */
export function Hoja({ titulo, onCerrar, pie, error, children }) {
  const ref  = useRef(null)
  const alto = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  // Al aparecer un error, mostrarlo aunque la hoja esté desplazada.
  useEffect(() => { if (error) alto.current?.scrollTo({ top: 0 }) }, [error])
  return (
    <dialog ref={ref}
      onCancel={e => { e.preventDefault(); onCerrar() }}
      onClick={e => { if (e.target === ref.current) onCerrar() }}
      aria-label={typeof titulo === 'string' ? titulo : undefined}>
      <header>
        <h2 tabIndex={-1} autoFocus>{titulo}</h2>
        <BotonIcono icono="x" nombre="Cerrar" onClick={onCerrar} />
      </header>
      <div className="c" ref={alto}>
        {error && <p className="err" role="alert">{error}</p>}
        {children}
      </div>
      {pie && <footer>{pie}</footer>}
    </dialog>
  )
}

export function Avatar({ nombre, color }) {
  const ini = (nombre || '?').split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase()
  return (
    <span className="av" aria-hidden="true"
      style={color ? { background: `color-mix(in srgb, ${color} 78%, #000)`, color: '#fff' } : undefined}>{ini}</span>
  )
}

export function Etiqueta({ tipo = 'off', icono, children }) {
  return <span className={`tg ${tipo}`}>{icono && <Icono n={icono} s={14} />}{children}</span>
}

export function Fila({ icono, avatar, titulo, detalle, fin, flecha = true, ...props }) {
  return (
    <button type="button" className="row" {...props}>
      {icono && <Icono n={icono} />}
      {avatar}
      <span className="m"><b>{titulo}</b>{detalle && <span>{detalle}</span>}</span>
      {fin}
      {!fin && flecha && <Icono n="right" s={20} />}
    </button>
  )
}

export function Chip({ activo, children, ...props }) {
  return <button type="button" className="chip" aria-pressed={!!activo} {...props}>{children}</button>
}

export function Segmentos({ opciones, valor, onCambio, titulo }) {
  const seg = (
    <div className="seg">
      {opciones.map(([k, t]) => (
        <button key={k} type="button" aria-pressed={k === valor} onClick={() => onCambio(k)}>{t}</button>
      ))}
    </div>
  )
  return titulo ? <fieldset><legend>{titulo}</legend>{seg}</fieldset> : seg
}

/** Todo campo tiene un largo máximo, aunque no se indique. El servidor revisa lo mismo. */
export function Campo({ titulo, area, ...props }) {
  return <label className="f">{titulo}{area ? <textarea rows={3} maxLength={1000} {...props} /> : <input maxLength={props.type === 'password' ? 72 : 200} {...props} />}</label>
}

export function Selector({ titulo, opciones, ...props }) {
  return (
    <label className="f">{titulo}
      <select {...props}>{opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
    </label>
  )
}

export function Buscador({ valor, onCambio, texto }) {
  return (
    <div className="bus">
      <Icono n="search" s={20} />
      <input type="search" maxLength={100} value={valor} onChange={e => onCambio(e.target.value)}
        placeholder={texto} aria-label={texto} enterKeyHint="search" />
    </div>
  )
}

export function Vacio({ titulo, children }) {
  return <div className="vac"><b>{titulo}</b>{children}</div>
}

export function Cargando() {
  return <div className="carga" role="status" aria-label="Cargando"><i /><i /><i /><i /></div>
}

export function BarraDato({ titulo, valor, pct, color }) {
  return (
    <div className="bl" style={color ? { '--c': color } : undefined}>
      <div><span>{titulo}</span><b>{valor}</b></div>
      <u><i style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} /></u>
    </div>
  )
}
