'use client'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { Figtree } from 'next/font/google'

const figtree = Figtree({ subsets: ['latin'], display: 'swap' })

// ── Datos editables ───────────────────────────────────────────────────────────
const WHATSAPP         = '+56986934684'      // ← número real de Pinkline
const WHATSAPP_VISIBLE = '+56 9 8693 4684'
const INSTAGRAM        = 'pinkline.gym'      // ← sin @
const DIRECCION        = 'Doña Isabel 742, Lomas de lo Aguirre'
const DIRECCION_MAPA   = 'Doña Isabel 742, Pudahuel, Chile'

const MENU = [
  { label: 'Nosotras',  href: '#nosotras'  },
  { label: 'Servicios', href: '#servicios' },
  { label: 'Planes',    href: '#planes'    },
  { label: 'Horarios',  href: '#horarios'  },
  { label: 'Contacto',  href: '#contacto'  },
]

const SERVICIOS = [
  { nombre: 'Musculación', icono: '/musculacion_icon.webp', texto: 'Entrena con rutinas personalizadas enfocadas en fuerza e hipertrofia. Progresa de forma segura y efectiva sin importar tu nivel de experiencia.' },
  { nombre: 'GAP', icono: '/gap_icon.webp', texto: 'Clases dirigidas a tonificar y fortalecer glúteos, abdomen y piernas, con ejercicios específicos y progresivos.' },
  { nombre: 'Movilidad y flexibilidad', icono: '/flexibilidad_icon.webp', texto: 'Trabaja tu rango de movimiento, postura y elasticidad. Ideal para complementar cualquier entrenamiento y prevenir lesiones.' },
  { nombre: 'Kinesiología', icono: '/kine_icon.webp', texto: 'Atención kinesiológica integrada al entrenamiento para la recuperación de lesiones y el reintegro deportivo seguro.' },
]

const FOTOS = [
  { src: '/experiencia-1.webp', alt: 'Grupo de alumnas celebrando junto al rack' },
  { src: '/experiencia-3.webp', alt: 'Rack de sentadillas, espejo iluminado y letrero de neón' },
  { src: '/experiencia-9.webp', alt: 'Tres mujeres abrazadas bajo el letrero de Pinkline' },
  { src: '/experiencia-6.webp', alt: 'Vista general de la sala con banca y máquinas' },
  { src: '/experiencia-7.webp', alt: 'Seis alumnas después de entrenar' },
  { src: '/experiencia-4.webp', alt: 'Tres mujeres posando frente al muro con la frase Cree en ti' },
  { src: '/experiencia-5.webp', alt: 'Rack y cajón para glúteos frente al espejo' },
  { src: '/experiencia-2.webp', alt: 'Alumnas sonriendo bajo el letrero de Pinkline' },
  { src: '/experiencia-8.webp', alt: 'Grupo de alumnas en la sala de entrenamiento' },
]

const FRECUENCIAS = [2, 3, 4] as const
type Frecuencia = (typeof FRECUENCIAS)[number]

const PLANES: { nombre: string; texto: string; corto: string; popular?: boolean; precios: Record<Frecuencia, string> }[] = [
  {
    nombre: 'Personalizado',
    texto: 'Sesiones individuales de una hora. Trabajas sola con tu profesora, con dedicación exclusiva.',
    corto: 'Entrenas sola con tu profesora, en sesiones de una hora.',
    popular: true,
    precios: { 2: '$160.000', 3: '$190.000', 4: '$250.000' },
  },
  {
    nombre: 'Semi personalizado',
    texto: 'Grupos reducidos de mujeres. Cada una entrena con su propia pauta, en ambiente grupal y con atención individual.',
    corto: 'Entrenas en un grupo reducido de mujeres, cada una con su propia pauta.',
    precios: { 2: '$110.000', 3: '$130.000', 4: '$160.000' },
  },
]

const PASOS = [
  { titulo: 'Escríbenos por WhatsApp', texto: 'Cuéntanos qué buscas y coordinamos tu visita.' },
  { titulo: 'Ven a tu clase de prueba', texto: 'Es gratis y conoces el espacio en persona.' },
  { titulo: 'Elige tu plan y tu horario', texto: 'Lo armamos contigo, según tu rutina.' },
]

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const MOMENTOS = ['Mañana', 'Tarde']

const PREGUNTAS = [
  { p: '¿Necesito experiencia para empezar?', r: 'No. Entrenan mujeres de todos los niveles y siempre vas a contar con acompañamiento profesional.' },
  { p: '¿La clase de prueba tiene costo?', r: 'No, es totalmente gratis. Escríbenos por WhatsApp para agendarla.' },
  { p: '¿Qué diferencia hay entre los dos planes?', r: 'En el personalizado entrenas sola con tu profesora. En el semi personalizado entrenas en un grupo reducido y cada una sigue su propia pauta.' },
  { p: '¿Qué días abren?', r: 'De lunes a sábado. Escríbenos y te confirmamos los horarios disponibles.' },
]

// Abre WhatsApp con el mensaje ya escrito
function linkWhatsapp(mensaje: string) {
  return `https://wa.me/${WHATSAPP.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`
}
const WA_PRUEBA  = linkWhatsapp('Hola Pinkline, quiero agendar mi clase de prueba gratis.')
const WA_ELEGIR  = linkWhatsapp('Hola Pinkline, ¿me ayudan a elegir un plan?')
const WA_GENERAL = linkWhatsapp('Hola Pinkline, tengo una consulta.')
const MAPA = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(DIRECCION_MAPA)}`

function unirConY(items: string[]) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`
}

// ── Piezas ────────────────────────────────────────────────────────────────────
const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-current'
const BOTON = `inline-flex items-center justify-center text-center font-bold rounded-full px-7 min-h-13 py-3 text-base touch-manipulation select-none transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97] ${FOCO}`
const TITULO = 'text-[2rem] sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] leading-[1.02] text-balance'

function Externo({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}

function IconoWhatsapp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

function Trazo({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

// ── Logo original (trazos de Pinkline.svg) ────────────────────────────────────
const LETRAS_PINK = [
  'M48.4,97v10.3c2-3.6,4.6-6.5,7.7-8.7,3.2-2.2,7.1-3.2,12-3.2s7.2.7,10.1,2.1c2.9,1.4,5.2,3.3,7.1,5.8,1.9,2.5,3.3,5.4,4.2,8.9.9,3.4,1.4,7.1,1.4,11.1s-.6,8.7-1.7,12.2c-1.1,3.5-2.7,6.4-4.8,8.8-2.1,2.4-4.5,4.2-7.4,5.4-2.9,1.2-6.1,1.9-9.6,1.9s-7.6-.9-10.9-2.6c-3.4-1.7-6-4.6-8-8.7v29.6h-3.9v-72.9h3.9ZM48.2,125.9c0,3.2.4,6.4,1.2,9.5.8,3.1,2.6,5.9,5.4,8.5,1.8,1.5,3.7,2.6,5.8,3.2,2.1.7,4.3,1,6.6,1s5.6-.5,8-1.5c2.4-1,4.5-2.5,6.2-4.5,1.7-2,3-4.6,4-7.7.9-3.1,1.4-6.7,1.4-10.9s-.4-7.7-1.3-10.8c-.9-3.1-2.2-5.6-3.9-7.7-1.7-2.1-3.7-3.6-6-4.6-2.3-1-4.9-1.5-7.7-1.5s-4.4.3-6.6,1c-2.2.7-4.2,1.8-6,3.3-2.4,2.1-4.2,4.6-5.3,7.6-1.1,3-1.7,6.3-1.7,9.8v5.3Z',
  'M105.7,76.3h4.1v9.5h-4.1v-9.5ZM105.8,97h3.9v52.9h-3.9v-52.9Z',
  'M126.7,97h3.9v9.1c2.7-3.7,5.9-6.4,9.3-8.1,3.5-1.7,7.2-2.6,11.3-2.6,6,0,10.4,1.7,13.2,5.1,2.9,3.4,4.3,8.1,4.3,14.2v35.3h-3.9v-34.4c0-5.6-1.1-9.7-3.4-12.5-2.2-2.8-5.9-4.1-10.9-4.1s-10.6,1.9-14.8,5.8c-2.1,1.9-3.4,3.7-4.1,5.6-.7,1.9-1,4.4-1,7.5v32.1h-3.9v-52.9Z',
  'M202.6,116.9l-13.2,11.9v21.1h-3.9v-73.6h3.9v48.1l30.3-27.4h4.9l-19.2,17.5,21.6,35.4h-4.5l-20-33Z',
]
const LETRAS_LINE = [
  'M106.4,161.5h14.4v73.6h-14.4v-73.6Z',
  'M135.7,161.5h14.8v13h-14.8v-13ZM135.9,181.3h14.4v53.8h-14.4v-53.8Z',
  'M165.4,181.3h14v7.4c2.1-3.2,4.7-5.5,7.6-6.9,2.9-1.4,6-2.2,9.1-2.2,6.1,0,10.7,1.6,13.6,4.8,3,3.2,4.4,8.2,4.4,15.1v35.6h-14.4v-33.6c0-3.8-.7-6.4-2.2-7.7-1.4-1.4-3.4-2.1-5.8-2.1s-3.5.3-4.8.8c-1.3.6-2.6,1.3-3.8,2.4-1,1-1.8,2.1-2.4,3.5-.7,1.3-1,2.8-1,4.4v32.4h-14.4v-53.8Z',
  'M277.9,218.3c-1,6-3.4,10.6-7.3,13.8-3.9,3.1-9.5,4.7-17,4.7s-15.7-2.5-20.2-7.4c-4.5-4.9-6.8-12-6.8-21s.7-8.6,2-12.1c1.3-3.5,3.1-6.5,5.5-9,2.4-2.5,5.2-4.3,8.5-5.6,3.3-1.3,6.9-1.9,10.9-1.9,8.2,0,14.4,2.4,18.6,7.1,4.2,4.7,6.2,11.1,6.2,19.2v5.8h-37.3c.1,4.3,1.2,7.7,3.3,10.2,2.1,2.4,5.2,3.7,9.3,3.7s9.1-2.4,10.1-7.2h14ZM264.6,202.2c0-3.7-.9-6.6-2.7-8.7-1.8-2.1-4.7-3.1-8.5-3.1s-3.6.3-5.1.9c-1.4.6-2.7,1.5-3.7,2.5-1,1.1-1.8,2.3-2.3,3.7-.6,1.4-.9,2.9-.9,4.6h23.2Z',
]
// De adentro hacia afuera, como se cargan los discos en una barra
const DISCOS_IZQ = [
  'M64.6,223h0v-36.5h3.4v33.1c0,1.9-1.5,3.4-3.4,3.4Z',
  'M54.9,220.2h0v-30.9h3.4v27.6c0,1.9-1.5,3.4-3.4,3.4Z',
  'M45.2,209.7h0v-9.9h3.4v6.5c0,1.9-1.5,3.4-3.4,3.4Z',
]
const DISCOS_DER = [
  'M255.4,140.2h0v-36.5h3.4v33.1c0,1.9-1.5,3.4-3.4,3.4Z',
  'M265.1,137.4h0v-30.9h3.4v27.6c0,1.9-1.5,3.4-3.4,3.4Z',
  'M274.9,126.9h0v-9.9h3.4v6.5c0,1.9-1.5,3.4-3.4,3.4Z',
]

function retraso(ms: number, x?: string) {
  return { '--d': `${ms}ms`, ...(x && { '--x': x }) } as CSSProperties
}

function Logo({ animado, className }: { animado?: boolean; className?: string }) {
  return (
    <svg viewBox="42 72 240 168" role="img" aria-label="Pinkline" className={`${animado ? 'logo-animado overflow-visible' : ''} ${className ?? ''}`}>
      <g fill="currentColor">
        {LETRAS_PINK.map((d, i) => <path key={d} d={d} data-parte="fina" style={retraso(120 + i * 70)} />)}
        {LETRAS_LINE.map((d, i) => <path key={d} d={d} data-parte="gruesa" style={retraso(420 + i * 80)} />)}
      </g>
      <g className="fill-marca-viva">
        <rect x="229.6" y="120.2" width="27.5" height="3.4" data-parte="barra" style={{ ...retraso(700), transformOrigin: 'left' }} />
        {DISCOS_DER.map((d, i) => <path key={d} d={d} data-parte="disco" style={retraso(950 + i * 130, '28px')} />)}
        <rect x="66.3" y="203.1" width="27.9" height="3.4" data-parte="barra" style={{ ...retraso(820), transformOrigin: 'right' }} />
        {DISCOS_IZQ.map((d, i) => <path key={d} d={d} data-parte="disco" style={retraso(1070 + i * 130, '-28px')} />)}
      </g>
    </svg>
  )
}

// ── Navegación ────────────────────────────────────────────────────────────────
function Navegacion() {
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState('')

  // Marca en el menú la sección que se está viendo
  useEffect(() => {
    const observador = new IntersectionObserver(
      entradas => entradas.forEach(e => {
        const href = `#${e.target.id}`
        if (e.isIntersecting) setActivo(href)
        else setActivo(a => (a === href ? '' : a))
      }),
      { rootMargin: '-45% 0px -54% 0px' },
    )
    MENU.forEach(({ href }) => {
      const seccion = document.querySelector(href)
      if (seccion) observador.observe(seccion)
    })
    return () => observador.disconnect()
  }, [])

  return (
    <header
      className="sticky top-0 z-50 bg-tinta text-white"
      onKeyDown={e => { if (e.key === 'Escape') setAbierto(false) }}
    >
      <nav aria-label="Principal" className="max-w-[86rem] mx-auto px-5 lg:px-10 h-16 lg:h-20 grid grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-6">
        <a href="#inicio" aria-label="Pinkline, ir al inicio" className={`justify-self-start rounded ${FOCO}`}>
          <Logo className="h-11 lg:h-14 w-auto" />
        </a>

        <div className="hidden lg:flex items-center gap-1">
          {MENU.map(({ label, href }) => (
            <a
              key={href}
              href={href}
              aria-current={activo === href ? 'location' : undefined}
              className={`text-base font-medium px-4 py-2.5 rounded-full transition-colors duration-150 ${FOCO} ${activo === href ? 'bg-muro text-tinta' : 'hover:bg-white/12'}`}
            >
              {label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2 justify-self-end">
          <Link href="/login" className={`${BOTON} px-5! min-h-11! py-2! text-white hover:bg-white/12`}>
            Ingresar
          </Link>
          <Externo href={WA_PRUEBA} className={`${BOTON} max-lg:hidden whitespace-nowrap px-5! min-h-11! py-2! bg-white text-tinta hover:bg-muro`}>
            Clase gratis
          </Externo>
          <button
            type="button"
            onClick={() => setAbierto(v => !v)}
            aria-expanded={abierto}
            aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            className={`lg:hidden w-11 h-11 grid place-items-center rounded-full bg-white text-tinta touch-manipulation active:bg-muro ${FOCO}`}
          >
            <Trazo d={abierto ? 'M6 6l12 12M18 6L6 18' : 'M4 8h16M4 16h16'} className="w-6 h-6" />
          </button>
        </div>
      </nav>

      {abierto && (
        <div id="menu-movil" className="lg:hidden absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto bg-tinta px-5 pt-4 pb-8 flex flex-col">
          {MENU.map(({ label, href }) => (
            <a key={href} href={href} onClick={() => setAbierto(false)} className={`block py-3 text-4xl font-extrabold tracking-tight active:text-muro ${FOCO}`}>{label}</a>
          ))}
          <Externo href={WA_PRUEBA} className={`${BOTON} mt-8 bg-muro text-tinta`}>Agenda tu clase gratis</Externo>
        </div>
      )}
    </header>
  )
}

// ── Servicios en celular ──────────────────────────────────────────────────────
// Se toca un servicio y su explicación aparece abajo, sin mover la página
function ServiciosMovil() {
  const [activo, setActivo] = useState(0)
  return (
    <div className="lg:hidden mt-6">
      <div className="grid grid-cols-2 gap-2">
        {SERVICIOS.map(({ nombre, icono }, i) => (
          <button
            key={nombre}
            type="button"
            aria-pressed={activo === i}
            onClick={() => setActivo(i)}
            className={`flex flex-col items-start justify-between gap-4 min-h-28 p-4 rounded-2xl text-left font-bold leading-tight touch-manipulation select-none transition-[transform,background-color,color] duration-200 ease-out active:scale-[0.97] ${FOCO} ${activo === i ? 'bg-muro text-tinta' : 'bg-white/8'}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icono} alt="" loading="lazy" className={`w-9 h-9 object-contain transition-[filter] duration-200 ${activo === i ? 'brightness-0' : ''}`} />
            {nombre}
          </button>
        ))}
      </div>
      <div className="grid mt-5" aria-live="polite">
        {SERVICIOS.map(({ nombre, texto }, i) => (
          <p key={nombre} className={`[grid-area:1/1] leading-relaxed text-[#f3dcea] transition-opacity duration-200 ${activo === i ? '' : 'invisible opacity-0'}`}>{texto}</p>
        ))}
      </div>
    </div>
  )
}

// ── Galería ───────────────────────────────────────────────────────────────────
function Galeria() {
  const pista = useRef<HTMLUListElement>(null)
  function mover(sentido: 1 | -1) {
    const ul = pista.current
    if (!ul) return
    const paso = (ul.firstElementChild as HTMLElement).offsetWidth + parseFloat(getComputedStyle(ul).columnGap)
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ul.scrollBy({ left: paso * sentido, behavior: quieto ? 'auto' : 'smooth' })
  }
  const flecha = `w-13 h-13 grid place-items-center rounded-full bg-tinta text-white touch-manipulation transition-[transform,background-color] duration-150 ease-out hover:bg-marca active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-tinta`
  return (
    <section aria-labelledby="momentos" className="bg-muro-claro py-12 lg:py-24 overflow-hidden">
      <div className="max-w-[86rem] mx-auto px-5 lg:px-10 flex items-end justify-between gap-6 mb-6 lg:mb-10">
        <h2 id="momentos" className={TITULO}>Momentos Pinkline</h2>
        <div className="hidden sm:flex gap-2 shrink-0">
          <button type="button" onClick={() => mover(-1)} aria-label="Fotos anteriores" className={flecha}><Trazo d="M15 5l-7 7 7 7" className="w-6 h-6" /></button>
          <button type="button" onClick={() => mover(1)} aria-label="Fotos siguientes" className={flecha}><Trazo d="M9 5l7 7-7 7" className="w-6 h-6" /></button>
        </div>
      </div>
      <ul
        ref={pista}
        tabIndex={0}
        aria-label="Fotos del gimnasio"
        className="flex gap-3 lg:gap-4 overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] px-5 lg:px-[max(2.5rem,calc((100vw-86rem)/2+2.5rem))] scroll-px-5 lg:scroll-px-[max(2.5rem,calc((100vw-86rem)/2+2.5rem))] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tinta"
      >
        {FOTOS.map(({ src, alt }) => (
          <li key={src} className="snap-start shrink-0 w-[62vw] max-w-[21rem] lg:max-w-[24rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} loading="lazy" width={900} height={1200} className="w-full aspect-3/4 object-cover rounded-2xl" />
          </li>
        ))}
      </ul>
    </section>
  )
}

// ── Planes ────────────────────────────────────────────────────────────────────
function Planes() {
  const [veces, setVeces] = useState<Frecuencia>(3)
  const [elegido, setElegido] = useState(0)
  const plan = PLANES[elegido]
  return (
    <section id="planes" className="scroll-mt-16 lg:scroll-mt-20 bg-white py-12 lg:py-24 px-5 lg:px-10">
      <div className="max-w-[81rem] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-6 lg:mb-10">
          <h2 className={TITULO}>Planes y precios</h2>
          <fieldset className="max-lg:hidden">
            <legend className="font-medium mb-3">¿Cuántas veces por semana?</legend>
            <div className="inline-flex rounded-full bg-muro-claro p-1.5">
              {FRECUENCIAS.map(f => (
                <label key={f} className="cursor-pointer touch-manipulation">
                  <input type="radio" name="frecuencia" value={f} checked={veces === f} onChange={() => setVeces(f)} className="peer sr-only" />
                  <span className="grid place-items-center min-h-11 px-6 rounded-full font-bold select-none transition-colors duration-150 peer-checked:bg-tinta peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tinta">
                    {f} veces
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {/* Celular: un plan a la vez, con sus tres precios a la vista */}
        <div className="lg:hidden rounded-3xl bg-muro-claro p-4 sm:p-8">
          <fieldset>
            <legend className="sr-only">Elige un plan</legend>
            <div className="relative grid grid-cols-2 rounded-2xl bg-white p-1">
              <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-tinta transition-transform duration-250 ease-out motion-reduce:transition-none ${elegido ? 'translate-x-full' : ''}`} />
              {PLANES.map(({ nombre }, i) => (
                <label key={nombre} className="relative cursor-pointer touch-manipulation">
                  <input type="radio" name="plan" checked={elegido === i} onChange={() => setElegido(i)} className="peer sr-only" />
                  <span className="grid place-items-center text-center min-h-12 px-1 rounded-xl text-[0.9375rem] font-bold leading-tight select-none transition-colors duration-200 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tinta">
                    {nombre}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div key={plan.nombre} className="aparece px-1 mt-5">
            <p className="leading-snug min-h-[2lh]">{plan.corto}</p>
          </div>

          <fieldset className="mt-5">
            <legend className="font-bold px-1 mb-2">Veces por semana y valor al mes</legend>
            <div className="grid gap-2">
              {FRECUENCIAS.map(f => (
                <label key={f} className="cursor-pointer touch-manipulation">
                  <input type="radio" name="frecuencia-movil" checked={veces === f} onChange={() => setVeces(f)} className="peer sr-only" />
                  <span className="group flex items-center gap-3 min-h-15 px-4 rounded-2xl bg-white select-none transition-colors duration-150 peer-checked:bg-muro peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tinta">
                    <span aria-hidden="true" className={`w-5 h-5 shrink-0 rounded-full border-2 border-tinta transition-[border-width] duration-150 ${veces === f ? 'border-[6px]' : ''}`} />
                    <span className="font-medium">{f} veces</span>
                    <span className="ml-auto text-2xl font-extrabold tracking-tight tabular-nums">{plan.precios[f]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <Externo
            href={linkWhatsapp(`Hola Pinkline, me interesa el plan ${plan.nombre.toLowerCase()}, ${veces} veces por semana.`)}
            className={`${BOTON} w-full mt-4 bg-tinta text-white hover:bg-marca`}
          >
            Consultar este plan
          </Externo>
        </div>

        <div className="hidden lg:grid lg:grid-cols-2 gap-4">
          {PLANES.map(({ nombre, texto, popular, precios }) => (
            <article key={nombre} className={`flex flex-col rounded-2xl p-7 sm:p-10 ${popular ? 'bg-muro' : 'bg-muro-claro'}`}>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{nombre}</h3>
              {popular && <p className="font-medium mt-1">El más popular</p>}
              <p className="text-lg leading-relaxed max-w-[44ch] mt-4 mb-10">{texto}</p>
              <p className="mt-auto mb-8" aria-live="polite">
                <span className="block text-[clamp(2.75rem,15vw,6.5rem)] lg:text-[clamp(4rem,7.2vw,6.5rem)] font-extrabold tracking-[-0.04em] leading-none tabular-nums">{precios[veces]}</span>
                <span className="block text-lg mt-3">al mes, {veces} veces por semana</span>
              </p>
              <Externo
                href={linkWhatsapp(`Hola Pinkline, me interesa el plan ${nombre.toLowerCase()}, ${veces} veces por semana.`)}
                className={`${BOTON} self-start bg-tinta text-white hover:bg-marca`}
              >
                Consultar este plan
              </Externo>
            </article>
          ))}
        </div>

        <p className="lg:text-lg mt-5 lg:mt-8 max-lg:text-center">
          ¿No sabes cuál elegir?{' '}
          <Externo href={WA_ELEGIR} className={`max-lg:inline-block font-bold text-marca underline decoration-2 underline-offset-4 rounded ${FOCO}`}>Escríbenos y te ayudamos</Externo>
        </p>
      </div>
    </section>
  )
}

// ── Horarios ──────────────────────────────────────────────────────────────────
function Horarios() {
  const [dias, setDias] = useState<string[]>([])
  const [momentos, setMomentos] = useState<string[]>([])

  function alternar(lista: string[], orden: string[], valor: string) {
    return orden.filter(x => (x === valor ? !lista.includes(x) : lista.includes(x)))
  }
  const partes = [
    dias.length ? `los días ${unirConY(dias.map(d => d.toLowerCase()))}` : '',
    momentos.length ? `en la ${unirConY(momentos.map(m => m.toLowerCase()))}` : '',
  ].filter(Boolean).join(' ')
  const mensaje = partes
    ? `Hola Pinkline, me gustaría entrenar ${partes}. ¿Qué horarios tienen disponibles?`
    : 'Hola Pinkline, quiero consultar los horarios disponibles.'

  function opcion(valor: string, activo: boolean, alPulsar: () => void, corto?: string) {
    return (
      <button
        key={valor}
        type="button"
        aria-pressed={activo}
        onClick={alPulsar}
        className={`min-h-12 lg:min-h-16 lg:px-8 rounded-xl lg:rounded-full text-[0.9375rem] sm:text-lg lg:text-2xl font-bold touch-manipulation select-none transition-[transform,background-color,color] duration-150 ease-out active:scale-[0.97] ${FOCO} ${activo ? 'bg-tinta text-white' : 'bg-white text-tinta hover:bg-muro-claro'}`}
      >
        <span className="lg:hidden" aria-hidden="true">{corto ?? valor}</span>
        <span className="max-lg:sr-only">{valor}</span>
      </button>
    )
  }

  return (
    <section id="horarios" className="scroll-mt-16 lg:scroll-mt-20 bg-muro py-12 lg:py-24 px-5 lg:px-10">
      <div className="max-w-[81rem] mx-auto grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] gap-6 lg:gap-10 lg:gap-x-20">
        <div>
          <h2 className={TITULO}>Arma tu horario</h2>
          <p className="lg:text-lg leading-snug lg:leading-relaxed max-w-[42ch] mt-3 lg:mt-6">
            Abrimos de lunes a sábado. Marca lo que te acomoda y te confirmamos por WhatsApp.
          </p>
        </div>
        <div className="space-y-5 lg:space-y-8 lg:row-span-2">
          <div role="group" aria-labelledby="que-dias">
            <p id="que-dias" className="font-medium mb-2 lg:mb-3">¿Qué días te acomodan?</p>
            <div className="grid grid-cols-6 gap-1.5 lg:flex lg:flex-wrap lg:gap-2">
              {DIAS.map(d => opcion(d, dias.includes(d), () => setDias(v => alternar(v, DIAS, d)), d.slice(0, 3)))}
            </div>
          </div>
          <div role="group" aria-labelledby="que-momento">
            <p id="que-momento" className="font-medium mb-2 lg:mb-3">¿En qué momento?</p>
            <div className="grid grid-cols-2 gap-1.5 lg:flex lg:flex-wrap lg:gap-2">
              {MOMENTOS.map(m => opcion(m, momentos.includes(m), () => setMomentos(v => alternar(v, MOMENTOS, m))))}
            </div>
          </div>
        </div>
        <div className="max-w-[36rem]">
          <p className="font-medium mb-2 lg:mb-3">Tu mensaje</p>
          <p aria-live="polite" className="bg-white rounded-2xl rounded-bl-sm p-4 lg:p-6 lg:text-2xl font-medium leading-snug min-h-[calc(3lh+2rem)] lg:min-h-32">{mensaje}</p>
          <Externo href={linkWhatsapp(mensaje)} className={`${BOTON} gap-3 max-lg:w-full mt-4 lg:mt-5 bg-tinta text-white hover:bg-marca`}>
            <IconoWhatsapp className="w-5 h-5" /> Consultar mi horario
          </Externo>
        </div>
      </div>
    </section>
  )
}

// ── Botón flotante WhatsApp ───────────────────────────────────────────────────
// Se esconde en las secciones que ya tienen su propio botón de WhatsApp
function BotonFlotante() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const enPantalla = new Set<Element>()
    const observador = new IntersectionObserver(entradas => {
      entradas.forEach(e => (e.isIntersecting ? enPantalla.add(e.target) : enPantalla.delete(e.target)))
      setVisible(enPantalla.size === 0)
    }, { rootMargin: '-80px 0px -80px 0px' })
    document.querySelectorAll('#inicio, #planes, #horarios, #contacto').forEach(el => observador.observe(el))
    return () => observador.disconnect()
  }, [])
  return (
    <Externo
      href={WA_GENERAL}
      className={`fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full grid place-items-center bg-[#25D366] text-white shadow-[0_8px_20px_-6px_rgba(33,10,26,0.5)] touch-manipulation transition-[transform,opacity,visibility] duration-200 ease-out active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-tinta ${visible ? '' : 'invisible opacity-0 scale-90'}`}
    >
      <IconoWhatsapp className="w-7 h-7" />
      <span className="sr-only">Chatear por WhatsApp</span>
    </Externo>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function LandingPage() {
  return (
    <div className={`${figtree.className} min-h-screen bg-white text-tinta antialiased selection:bg-tinta selection:text-white [-webkit-tap-highlight-color:transparent]`}>
      <Navegacion />

      <main>
        {/* ── Portada ── */}
        <section id="inicio" className="scroll-mt-16 lg:scroll-mt-20 bg-tinta text-white overflow-hidden">
          <div className="max-w-[86rem] mx-auto px-5 lg:px-10 pt-8 pb-9 lg:py-10 grid lg:grid-cols-[1fr_1.2fr] gap-8 lg:gap-16 items-center lg:min-h-[min(calc(100svh-11rem),46rem)]">
            <Logo animado className="w-[72%] max-w-[22rem] lg:w-full lg:max-w-none h-auto lg:order-2" />
            <div>
              <h1 className="text-[clamp(2.5rem,11.5vw,4.5rem)] lg:text-[clamp(3.25rem,5.2vw,5.25rem)] leading-[0.98] tracking-[-0.035em] font-extrabold">
                <span className="block font-light">Tu mejor</span>
                <span className="block font-light">versión</span>
                <span className="block text-muro">empieza acá.</span>
              </h1>
              <p className="text-lg lg:text-xl leading-snug max-w-[30ch] mt-5 lg:mt-7">
                Entrenamiento personalizado en un gimnasio solo para mujeres.
              </p>
              <Externo href={WA_PRUEBA} className={`${BOTON} max-sm:w-full mt-7 lg:mt-9 bg-muro text-tinta hover:bg-white`}>
                Agenda tu clase gratis
              </Externo>
            </div>
          </div>
          <div className="bg-muro text-tinta text-sm sm:text-lg lg:text-2xl font-bold tracking-tight">
            <ul className="max-w-[86rem] mx-auto px-3 lg:px-10 py-4 lg:py-6 flex justify-around lg:justify-between text-center">
              <li>Solo mujeres</li>
              <li className="max-lg:hidden">Todos los niveles</li>
              <li>Lunes a sábado</li>
              <li>Prueba gratis</li>
            </ul>
          </div>
        </section>

        {/* ── Nosotras ── */}
        <section id="nosotras" className="scroll-mt-16 lg:scroll-mt-20 py-12 lg:py-24 px-5 lg:px-10">
          <div className="max-w-[81rem] mx-auto">
            <h2 className="text-[2rem] sm:text-6xl lg:text-[clamp(4.5rem,7.4vw,6.6rem)] font-light tracking-[-0.035em] leading-[1.02] text-balance">
              Un espacio propio: cómodo, seguro y <strong className="font-extrabold">pensado solo para mujeres.</strong>
            </h2>
            <div className="grid lg:grid-cols-3 gap-3 lg:gap-12 mt-5 lg:mt-16 lg:text-xl leading-relaxed">
              <p>No importa si estás empezando o ya tienes experiencia: siempre vas a contar con acompañamiento profesional real.</p>
              <p className="max-lg:hidden">Trabajamos para que construyas hábitos que te duren, avances a tu propio ritmo y disfrutes cada etapa del camino.</p>
              <p className="font-bold">Acá no entrenas sola: cada logro se celebra en comunidad.</p>
            </div>
          </div>
        </section>

        {/* ── Servicios ── */}
        <section id="servicios" className="scroll-mt-16 lg:scroll-mt-20 bg-tinta text-white py-12 lg:py-24 px-5 lg:px-10">
          <div className="max-w-[81rem] mx-auto">
            <h2 className={TITULO}>Un enfoque integral</h2>
            <ServiciosMovil />
            <ul className="max-lg:hidden mt-12 divide-y divide-white/15">
              {SERVICIOS.map(({ nombre, icono, texto }) => (
                <li key={nombre} className="py-10 grid grid-cols-[6rem_1.25fr_1fr] gap-x-12 items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={icono} alt="" loading="lazy" className="w-full aspect-square object-contain" />
                  <h3 className="text-6xl font-extrabold tracking-[-0.03em] leading-[1.02] text-muro">{nombre}</h3>
                  <p className="text-lg leading-relaxed text-[#f3dcea]">{texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Galeria />
        <Planes />

        {/* ── Cómo empezar ── */}
        <section aria-labelledby="empezar" className="bg-white pb-12 lg:pb-24 px-5 lg:px-10">
          <div className="max-w-[81rem] mx-auto">
            <h2 id="empezar" className={TITULO}>Empezar es fácil</h2>
            <ol className="mt-6 lg:mt-12 grid lg:grid-cols-3 lg:gap-12">
              {PASOS.map(({ titulo, texto }, i) => (
                <li key={titulo} className="group relative grid grid-cols-[2.5rem_1fr] lg:grid-cols-[6rem_1fr] gap-4 items-start max-lg:pb-6 max-lg:last:pb-0">
                  <span aria-hidden="true" className="absolute lg:hidden left-[1.1875rem] top-10 bottom-0 w-0.5 bg-muro group-last:hidden" />
                  <span aria-hidden="true" className="max-lg:grid max-lg:place-items-center max-lg:w-10 max-lg:h-10 max-lg:rounded-full max-lg:bg-muro max-lg:text-lg max-lg:font-extrabold lg:text-[8.5rem] lg:font-light lg:leading-[0.8] lg:tracking-tighter lg:text-marca">{i + 1}</span>
                  <div>
                    <h3 className="text-lg lg:text-[1.75rem] font-bold tracking-tight leading-tight max-lg:pt-1.5">{titulo}</h3>
                    <p className="lg:text-lg leading-snug lg:leading-relaxed mt-1 lg:mt-2">{texto}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Horarios />

        {/* ── Preguntas ── */}
        <section aria-labelledby="preguntas" className="bg-white py-12 lg:py-24 px-5 lg:px-10">
          <div className="max-w-[81rem] mx-auto grid lg:grid-cols-[1fr_1.35fr] lg:grid-rows-[auto_1fr] gap-x-20">
            <div className="contents lg:block">
              <h2 id="preguntas" className={TITULO}>Preguntas frecuentes</h2>
              <p className="max-lg:hidden text-lg leading-relaxed mt-6">¿Te quedó otra duda?</p>
              <Externo href={WA_GENERAL} className={`${BOTON} gap-3 mt-4 max-lg:order-last max-lg:mt-6 bg-tinta text-white hover:bg-marca`}>
                <IconoWhatsapp className="w-5 h-5" /> <span className="lg:hidden">Hacer otra pregunta</span><span className="max-lg:hidden">Pregúntanos</span>
              </Externo>
            </div>
            <div className="divide-y divide-tinta/15 max-lg:mt-3">
              {PREGUNTAS.map(({ p, r }) => (
                <details key={p} name="preguntas" className="group">
                  <summary className={`flex items-center justify-between gap-4 py-4 lg:py-5 text-[1.0625rem] lg:text-xl leading-snug font-bold cursor-pointer list-none [&::-webkit-details-marker]:hidden touch-manipulation rounded ${FOCO}`}>
                    {p}
                    <Trazo d="M6 9l6 6 6-6" className="w-6 h-6 shrink-0 text-marca transition-transform duration-200 ease-out motion-reduce:transition-none group-open:rotate-180" />
                  </summary>
                  <p className="lg:text-lg leading-relaxed max-w-[60ch] pb-5 lg:pb-7">{r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── Contacto ── */}
        <section id="contacto" className="scroll-mt-16 lg:scroll-mt-20 bg-tinta text-white py-12 lg:py-24 px-5 lg:px-10">
          <div className="max-w-[81rem] mx-auto grid lg:grid-cols-2 gap-9 lg:gap-20 lg:items-end">
            <div>
              <h2 className="text-[2.5rem] sm:text-7xl lg:text-[clamp(4.5rem,7vw,6.25rem)] font-extrabold tracking-[-0.035em] leading-[0.98]">
                <span className="block font-light">¿Lista para</span> empezar?
              </h2>
              <p className="lg:text-xl leading-relaxed text-[#f3dcea] max-w-[40ch] mt-4 lg:mt-6">
                Ven a tu clase de prueba totalmente gratis y conoce Pinkline en persona.
              </p>
              <Externo href={WA_PRUEBA} className={`${BOTON} max-sm:w-full mt-6 lg:mt-8 bg-muro text-tinta hover:bg-white`}>
                Agenda tu clase gratis
              </Externo>
            </div>
            <dl className="divide-y divide-white/15">
              {[
                { t: 'Dirección', v: DIRECCION, href: MAPA },
                { t: 'WhatsApp', v: WHATSAPP_VISIBLE, href: WA_GENERAL },
                { t: 'Instagram', v: `@${INSTAGRAM}`, href: `https://instagram.com/${INSTAGRAM}` },
              ].map(({ t, v, href }) => (
                <div key={t} className="py-4 lg:py-6 first:pt-0 last:pb-0">
                  <dt className="text-sm lg:text-base text-[#dcb9cf] mb-0.5 lg:mb-1">{t}</dt>
                  <dd><Externo href={href} className={`text-lg sm:text-3xl font-bold tracking-tight leading-tight underline decoration-2 decoration-muro underline-offset-6 hover:text-muro transition-colors rounded ${FOCO}`}>{v}</Externo></dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      {/* ── Pie de página ── */}
      <footer className="bg-tinta text-[#dcb9cf] px-5 lg:px-10 pt-2 pb-10 sm:pb-12">
        <div className="max-w-[81rem] mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-8 sm:pr-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/imagenes pinkline/Pinkline-blanco-tagline.svg" alt="Pinkline. Más que fitness, evolución femenina" loading="lazy" className="h-20 lg:h-28 w-auto self-start" />
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <span>© {new Date().getFullYear()} Pinkline</span>
            <Link href="/privacidad" className={`underline underline-offset-4 hover:text-white rounded ${FOCO}`}>Política de privacidad</Link>
            <Link href="/terminos" className={`underline underline-offset-4 hover:text-white rounded ${FOCO}`}>Términos de uso</Link>
            <Link href="/login" className={`underline underline-offset-4 hover:text-white rounded ${FOCO}`}>Ingresar al sistema</Link>
          </div>
        </div>
      </footer>

      <BotonFlotante />
    </div>
  )
}
