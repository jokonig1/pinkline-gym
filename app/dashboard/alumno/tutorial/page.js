'use client'
import { useRouter } from 'next/navigation'
import Tutorial from '@/app/dashboard/_components/alumna/Tutorial'

export default function VerTutorial() {
  const router = useRouter()
  return <Tutorial onListo={() => router.replace('/dashboard/alumno')} />
}
