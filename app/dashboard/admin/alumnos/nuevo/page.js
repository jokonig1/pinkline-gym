import { redirect } from 'next/navigation'

// El formulario se abre como hoja sobre la lista.
export default function NuevaAlumna() {
  redirect('/dashboard/admin/alumnos?nueva=1')
}
