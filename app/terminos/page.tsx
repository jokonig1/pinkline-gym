import Link from 'next/link'
import { CONDICIONES, GIMNASIO } from '@/lib/legal'

export const metadata = { title: 'Términos de uso | Pinkline Gimnasio' }

const ACTUALIZADA = 'diciembre de 2026'
const ENLACE = 'text-pink-500 hover:text-pink-400 underline underline-offset-4'

export default function Terminos() {
  const datos = [
    ['Nombre', GIMNASIO.nombre],
    ['Razón social', GIMNASIO.razonSocial],
    ['RUT', GIMNASIO.rut],
    ['Representante', GIMNASIO.representante],
    ['Dirección', GIMNASIO.direccion],
    ['Correo', GIMNASIO.correo],
    ['WhatsApp', GIMNASIO.whatsapp],
  ].filter(([, valor]) => valor)

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <nav className="border-b border-border px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-xl font-black tracking-widest text-pink-600">
            PINK<span className="text-foreground">LINE</span>
          </Link>
          <Link href="/" className="text-sm text-zinc-400 hover:text-foreground transition-colors">← Volver al inicio</Link>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-12 space-y-10">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black mb-3">Términos de uso</h1>
          <p className="text-zinc-400 text-sm">
            Última actualización: {ACTUALIZADA}. Explican cómo funcionan esta página y la aplicación para alumnas.
          </p>
        </div>

        <Seccion titulo="1. Quiénes somos">
          <dl className="bg-surface border border-border rounded-xl p-4 space-y-2">
            {datos.map(([titulo, valor]) => (
              <div key={titulo} className="flex gap-2">
                <dt className="w-28 shrink-0">{titulo}:</dt>
                <dd className="text-foreground min-w-0 [overflow-wrap:anywhere]">{valor}</dd>
              </div>
            ))}
          </dl>
        </Seccion>

        <Seccion titulo="2. Planes y precios">
          <p>
            Esta página informa los servicios, planes y precios del gimnasio, en pesos chilenos. Aquí no se compra ni
            se paga: el plan se contrata directamente con el gimnasio.
          </p>
          <p>
            Antes de que usted contrate le informamos por escrito el precio total, qué incluye el plan, los días y
            horarios, su duración y cómo ponerle término. Un cambio de precio no afecta el período que ya pagó.
          </p>
          <p>La clase de prueba es gratis y no la obliga a contratar un plan.</p>
        </Seccion>

        <Seccion titulo="3. Término del plan y devoluciones">
          <p>{CONDICIONES.cancelacion || 'Las condiciones para terminar un plan y pedir una devolución se le informan por escrito antes de contratar.'}</p>
          <p>{CONDICIONES.inasistencia || 'También le informamos antes qué pasa si falta a una clase o necesita cambiarla.'}</p>
          <p>
            Si contrató a distancia, por ejemplo por WhatsApp, puede arrepentirse dentro de los 10 días siguientes,
            siempre que todavía no haya comenzado a usar el servicio, según el artículo 3 bis de la Ley N° 19.496.
          </p>
        </Seccion>

        <Seccion titulo="4. Su cuenta en la aplicación">
          <p>
            La aplicación es solo para alumnas de {GIMNASIO.nombre}. Usted pide acceso y crea su
            contraseña; puede entrar cuando la administración acepta su solicitud. Si olvida la contraseña, le enviamos
            un enlace personal para crear otra. No comparta su contraseña ni ese enlace, y avísenos si cree que alguien más entró a su cuenta.
          </p>
          <p>
            Le pedimos que sus datos sean verdaderos y que no intente entrar a la información de otras personas ni
            alterar el funcionamiento de la página. Si alguien lo hace, podemos suspender su cuenta y le avisaremos el motivo.
          </p>
          <p>Puede pedir que eliminemos su cuenta cuando quiera, escribiendo a {GIMNASIO.correo}.</p>
        </Seccion>

        <Seccion titulo="5. Menores de 18 años">
          <p>
            Una menor de edad necesita la autorización de su madre, padre o representante legal para entrenar y para
            usar la aplicación. Esa persona también puede pedirnos ver, corregir o borrar sus datos.
          </p>
        </Seccion>

        <Seccion titulo="6. Salud y alimentación">
          <p>
            Cuéntenos sus lesiones, enfermedades o embarazo antes de entrenar, y avísenos si algo cambia. Así su coach
            puede adaptar el entrenamiento. Si tiene dudas sobre su salud, consulte primero con su médico.
          </p>
          <p>
            Las calorías y nutrientes que muestra la aplicación son aproximados. Las rutinas y dietas que ve ahí son una
            orientación y no reemplazan la atención de un médico o de una nutricionista.
          </p>
        </Seccion>

        <Seccion titulo="7. Fotos y contenido">
          <p>
            El nombre, el logo, los textos y las fotos de esta página pertenecen a {GIMNASIO.nombre} o se usan con
            autorización. Si aparece en una foto y quiere que la saquemos, escríbanos y lo haremos.
          </p>
        </Seccion>

        <Seccion titulo="8. Funcionamiento de la página">
          <p>
            Trabajamos para que la página y la aplicación estén siempre disponibles, pero pueden detenerse por
            mantención o por una falla. Si eso pasa, sus clases y su plan siguen igual.
          </p>
        </Seccion>

        <Seccion titulo="9. Sus derechos">
          <p>
            Nada de lo que dice aquí limita los derechos que le da la Ley N° 19.496 de protección al consumidor, ni la
            responsabilidad que esa ley le exige al gimnasio.
          </p>
          <p>
            Si tiene un reclamo, escríbanos primero para resolverlo. También puede reclamar en el{' '}
            <a href="https://www.sernac.cl" target="_blank" rel="noopener noreferrer" className={ENLACE}>Sernac</a>, por
            teléfono al 800 700 100, o en el juzgado de policía local que corresponda. Se aplican las leyes de Chile.
          </p>
          <p>
            El uso de sus datos personales se explica en la{' '}
            <Link href="/privacidad" className={ENLACE}>política de privacidad</Link>.
          </p>
        </Seccion>

        <Seccion titulo="10. Cambios">
          <p>
            Si cambiamos estos términos, publicaremos la nueva versión aquí con su fecha. Si el cambio es importante,
            avisaremos a las alumnas por correo o WhatsApp antes de que comience a regir.
          </p>
        </Seccion>
      </main>
    </div>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-black">{titulo}</h2>
      <div className="text-zinc-400 text-sm leading-relaxed space-y-3">{children}</div>
    </section>
  )
}
