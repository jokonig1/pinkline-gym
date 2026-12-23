import { redirect } from 'next/navigation'

// El formulario se abre como hoja sobre la lista.
export default function NuevaCoach() {
  redirect('/dashboard/admin/coaches?nueva=1')
}
