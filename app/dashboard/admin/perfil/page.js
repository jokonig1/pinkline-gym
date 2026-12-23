'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { COLORES_COACH } from '@/lib/constants'
import { useTheme } from '@/app/providers'
import { Avatar, Cabecera, Fila } from '@/app/dashboard/_components/movil/ui'
import AvisosCelular from '@/app/dashboard/_components/movil/AvisosCelular'
import CerrarSesion from '@/app/dashboard/_components/movil/CerrarSesion'
import { ElegirColor } from '@/app/dashboard/_components/movil/HojaCoach'
import { api } from '@/app/dashboard/_components/movil/util'
import { usePanel } from '@/app/dashboard/_components/movil/PanelMovil'

export default function MiPerfil() {
  const router = useRouter()
  const { theme, toggle } = useTheme()
  const { perfil, setPerfil, esCoach, avisar } = usePanel()
  const [error, setError] = useState('')

  async function cambiarColor(color) {
    const antes = perfil.color
    setPerfil(p => ({ ...p, color })); setError('')
    try { await api('/api/actualizar-coach', 'PATCH', { id: perfil.id, color }); avisar('Color guardado.') }
    catch (e) { setPerfil(p => ({ ...p, color: antes })); setError(e.message) }
  }

  return (
    <>
      <Cabecera titulo={<b>Mi perfil</b>} volver={() => router.back()} />
      <div className="cuerpo p">
        <div className="row" style={{ marginTop: 8 }}>
          <Avatar nombre={perfil.nombre} color={perfil.color != null ? COLORES_COACH[perfil.color % COLORES_COACH.length].border : null} />
          <span className="m"><b>{perfil.nombre}</b><span>{perfil.email}</span></span>
        </div>
        {!esCoach && <><div style={{ marginTop: 16 }}><ElegirColor valor={perfil.color} onCambio={cambiarColor} /></div>
        {error && <p className="err" role="alert">{error}</p>}
        <p className="g">Así se ven tus clases en Horarios. Elige uno que no use otra coach.</p></>}
        <section className="sec">
          <Fila icono="moon" titulo="Modo oscuro" role="switch" aria-checked={theme === 'dark'} onClick={toggle}
            fin={<span className="g">{theme === 'dark' ? 'Activado' : 'Desactivado'}</span>} />
          {!esCoach && <AvisosCelular como="fila" />}
          <Fila icono="web" titulo="Ver la página web" onClick={() => router.push('/?web=1')} />
          <CerrarSesion como="fila" />
        </section>
      </div>
    </>
  )
}
