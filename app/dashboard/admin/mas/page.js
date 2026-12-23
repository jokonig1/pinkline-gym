'use client'
import { useRouter } from 'next/navigation'
import { Cabecera, Etiqueta, Fila, Icono } from '@/app/dashboard/_components/movil/ui'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'
import CerrarSesion from '@/app/dashboard/_components/movil/CerrarSesion'

const DE_COACH = ['traspasos', 'perfil']
const OPCIONES = [
  ['key',   'Solicitudes', 'Dar acceso e invitar alumnas',     'solicitudes'],
  ['chart', 'Métricas',  'Asistencia, ingresos y costos',      'kpis'],
  ['users', 'Coaches',   'Equipo, colores y sus alumnas',      'coaches'],
  ['pesa',  'Rutinas',   'Plantillas y categorías',            'rutinas'],
  ['swap',  'Traspasos', 'Pasar clases o alumnas a otra coach', 'traspasos'],
  ['user',  'Mi perfil', 'Modo oscuro y sesión',        'perfil'],
]

export default function Mas() {
  const router = useRouter()
  const { solicitudes, base, esCoach } = usePanel()
  return (
    <>
      <Cabecera titulo={<b>Más</b>} />
      <div className="cuerpo p" style={{ paddingTop: 6 }}>
        {OPCIONES.filter(o => !esCoach || DE_COACH.includes(o[3])).map(([icono, titulo, detalle, ruta]) => (
          <Fila key={ruta} avatar={<span className="av"><Icono n={icono} /></span>} titulo={titulo} detalle={detalle}
            fin={ruta === 'solicitudes' && solicitudes > 0 && <Etiqueta tipo="av_">{solicitudes}</Etiqueta>}
            onClick={() => router.push(`${base}/${ruta}`)} />
        ))}
        <Fila avatar={<span className="av"><Icono n="web" /></span>} titulo="Ver la página web" detalle="Para volver, toca Ingresar"
          onClick={() => router.push('/?web=1')} />
        <CerrarSesion como="fila" />
      </div>
    </>
  )
}
