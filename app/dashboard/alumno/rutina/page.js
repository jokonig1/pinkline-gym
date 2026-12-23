'use client'
import { useMemo } from 'react'
import { useAlumna } from '@/app/dashboard/_components/alumna/PanelAlumna'
import RegistroRutina from '@/app/dashboard/_components/movil/RegistroRutina'
import { clasesDelDia, hoyIso } from '@/app/dashboard/_components/movil/util'

export default function MiRutina() {
  const { alumna, horarios, excepciones, sesiones, anotarSesion } = useAlumna()
  const fecha = hoyIso()
  const clase = clasesDelDia({ horarios, excepciones }, fecha)[0]
  const historial = useMemo(() => sesiones.filter(s => s.fecha < fecha), [sesiones, fecha])
  return (
    <RegistroRutina propia alumnoId={alumna.id} coachId={clase?.coach_id || alumna.coach_id || null} alumnoHorarioId={clase?.id || null}
      fecha={fecha} historial={historial} onGuardado={anotarSesion} />
  )
}
