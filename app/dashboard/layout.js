'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import PanelMovil from '@/app/dashboard/_components/movil/PanelMovil'
import PanelAlumna from '@/app/dashboard/_components/alumna/PanelAlumna'

/** Elige el panel según el rol. proxy.js ya manda a cada persona a las rutas del suyo. */
export default function DashboardLayout({ children }) {
  const router = useRouter()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    const supabase = createClient()
    async function getProfile() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(prof)
    }
    getProfile()
  }, [router])

  if (!profile) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-pink-600 text-2xl font-black tracking-widest animate-pulse">PINKLINE</div>
    </div>
  )

  return ['admin', 'coach'].includes(profile.rol)
    ? <PanelMovil perfil={profile}>{children}</PanelMovil>
    : <PanelAlumna>{children}</PanelAlumna>
}
