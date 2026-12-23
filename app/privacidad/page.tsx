'use client'
import Link from 'next/link'

import { GIMNASIO } from '@/lib/legal'

const CONTACTO_EMAIL = GIMNASIO.correo
const GIMNASIO_NOMBRE = GIMNASIO.nombre
const GIMNASIO_DIRECCION = GIMNASIO.direccion
const VIGENCIA_LEY = '15 de octubre de 2027' // Ley 21.855 la aplazó desde el 1-12-2026
const ACTUALIZADA = 'diciembre de 2026'

export default function PoliticaPrivacidad() {
  return (
    <div className="dark min-h-screen bg-background text-foreground">

      {/* Navbar mínimo */}
      <nav className="border-b border-border px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-xl font-black tracking-widest text-pink-600">
            PINK<span className="text-foreground">LINE</span>
          </Link>
          <Link href="/" className="text-sm text-zinc-500 hover:text-foreground transition-colors">
            ← Volver al inicio
          </Link>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-12 space-y-10">

        {/* Encabezado */}
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[3px] text-pink-600 mb-3">
            Documento legal
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-foreground mb-3">
            Política de Privacidad
          </h1>
          <p className="text-zinc-500 text-sm">
            <strong className="text-foreground">{GIMNASIO_NOMBRE}</strong> —
            Última actualización: {ACTUALIZADA}.
            Se rige por la <strong className="text-foreground">Ley N° 19.628</strong> sobre protección de
            la vida privada y se prepara para la <strong className="text-foreground">Ley N° 21.719</strong> de
            Protección de Datos Personales, que comienza a regir el {VIGENCIA_LEY}.
          </p>
        </div>

        <hr className="border-border" />

        {/* 1. Responsable */}
        <Section title="1. Responsable del tratamiento">
          <p>
            El responsable del tratamiento de sus datos personales es:
          </p>
          <InfoBox>
            <Item label="Nombre">{GIMNASIO_NOMBRE}</Item>
            {GIMNASIO.razonSocial && <Item label="Razón social">{GIMNASIO.razonSocial}</Item>}
            {GIMNASIO.rut && <Item label="RUT">{GIMNASIO.rut}</Item>}
            <Item label="Dirección">{GIMNASIO_DIRECCION}</Item>
            <Item label="Contacto"><a href={`mailto:${CONTACTO_EMAIL}`} className="text-pink-500 hover:text-pink-400">{CONTACTO_EMAIL}</a></Item>
          </InfoBox>
        </Section>

        {/* 2. Datos que recopilamos */}
        <Section title="2. Datos personales que recopilamos">
          <p>Para pedir acceso a la aplicación solo solicitamos nombre, correo, WhatsApp y una contraseña, que se guarda cifrada. Una vez que la administración acepta la solicitud, guardamos:</p>
          <ul className="space-y-1 mt-3">
            {[
              'Fecha de nacimiento, altura y peso',
              'Datos de salud: enfermedades, lesiones o restricciones que usted nos cuente (datos sensibles)',
              'Su objetivo en el gimnasio',
              'RUT, dirección y contacto de emergencia, si los entrega a la administración',
              'Si es menor de 18 años, el nombre y teléfono de quien la autoriza',
              'Su plan, horarios, asistencia y pagos registrados',
              'Las rutinas que realiza, con sus repeticiones y pesos, y la evolución de su peso corporal',
              'Las comidas que anote, con sus calorías, y la dieta que siga',
            ].map(item => (
              <li key={item} className="flex gap-2 text-zinc-400 text-sm">
                <span className="text-pink-500 shrink-0">·</span>{item}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-zinc-500 text-sm">
            Anotar comidas es voluntario. Las calorías que muestra la aplicación son aproximadas y no reemplazan
            la indicación de una nutricionista o de un médico.
          </p>
        </Section>

        {/* 3. Finalidad */}
        <Section title="3. Finalidad del tratamiento">
          <p>Sus datos se utilizan exclusivamente para:</p>
          <ul className="space-y-1 mt-3">
            {[
              'Gestionar su inscripción y membresía en el gimnasio',
              'Asignar un coach y horarios de entrenamiento',
              'Registrar asistencia y seguimiento de progreso físico',
              'Adaptar el entrenamiento a su estado de salud y a su objetivo',
              'Orientar su alimentación, si usted usa esa parte de la aplicación',
              'Coordinar clases y comunicaciones operativas',
              'Cumplir con obligaciones legales aplicables',
            ].map(item => (
              <li key={item} className="flex gap-2 text-zinc-400 text-sm">
                <span className="text-pink-500 shrink-0">·</span>{item}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-zinc-500 text-sm">
            <strong className="text-foreground">No compartimos</strong> sus datos con terceros con fines comerciales
            ni publicitarios, ni los vendemos.
          </p>
        </Section>

        {/* 4. Quién los ve */}
        <Section title="4. Quién puede ver sus datos">
          <ul className="space-y-1 mt-3">
            {[
              'Usted ve sus propios datos, nunca los de otra alumna',
              'La administración del gimnasio ve los datos de todas las alumnas',
              'Su coach ve su ficha, sus datos de salud, sus rutinas, su dieta y las comidas que anote',
              'Si otra coach reemplaza a la suya por unos días, puede ver esos datos mientras dura el reemplazo',
              'Las demás coaches solo ven su nombre y sus horarios en el calendario de clases',
            ].map(item => (
              <li key={item} className="flex gap-2 text-zinc-400 text-sm">
                <span className="text-pink-500 shrink-0">·</span>{item}
              </li>
            ))}
          </ul>
          <p>
            Para que la aplicación funcione usamos dos proveedores tecnológicos: Supabase, que guarda la base de
            datos y las cuentas, y Vercel, que aloja la página. Sus servidores pueden estar fuera de Chile y
            tratan los datos solo para prestarnos ese servicio. Para avisarle por correo que su acceso fue aceptado
            podemos usar Resend, un servicio de envío que recibe su nombre y su correo. Cuando alguien pide acceso, la administración
            puede recibir un aviso en su celular con su primer nombre, que viaja cifrado por el servicio de
            notificaciones del celular (por ejemplo, el de Apple o Google).
          </p>
        </Section>

        {/* 5. Base legal */}
        <Section title="5. Base legal del tratamiento">
          <p>
            El tratamiento de sus datos se basa en el <strong className="text-foreground">consentimiento
            expreso</strong> que usted otorga en la aplicación y en la <strong className="text-foreground">ejecución
            de la relación contractual</strong> de membresía. Antes de guardar sus datos de salud le pedimos
            marcar que acepta su uso, y registramos la fecha en que lo hizo. Puede retirar ese consentimiento
            cuando quiera, escribiéndonos al correo de contacto.
          </p>
          <p>
            Las menores de 18 años necesitan la autorización de su madre, padre o representante legal. La
            aplicación la pide antes de guardar sus datos, y registramos el nombre y teléfono de quien autoriza
            y la fecha.
          </p>
        </Section>

        {/* 6. Plazo de conservación */}
        <Section title="6. Plazo de conservación">
          <p>
            Sus datos se conservan mientras sea alumna de {GIMNASIO_NOMBRE}. Si deja de venir, su ficha queda
            inactiva y puede pedirnos que borremos sus datos y su cuenta. Solo conservaremos lo que una
            obligación legal nos exija, como los respaldos contables, y por el plazo que esa ley indique.
          </p>
        </Section>

        {/* 7. Derechos */}
        <Section title="7. Sus derechos">
          <p className="mb-4">
            Usted puede pedirnos lo siguiente sobre sus datos personales. La portabilidad es un derecho que
            agrega la Ley N° 21.719, y la atendemos desde ya:
          </p>

          <div className="space-y-4">
            <Derecho letra="A" titulo="Acceso">
              Solicitar información sobre qué datos personales suyos tenemos, de dónde provienen,
              con qué finalidad los usamos y si los hemos compartido con terceros.
            </Derecho>
            <Derecho letra="R" titulo="Rectificación">
              Solicitar la corrección de datos inexactos, incompletos o desactualizados.
            </Derecho>
            <Derecho letra="C" titulo="Cancelación (Supresión)">
              Solicitar la eliminación de sus datos cuando ya no sean necesarios para la finalidad
              con que fueron recogidos, haya revocado su consentimiento, u otros supuestos legales.
            </Derecho>
            <Derecho letra="O" titulo="Oposición">
              Oponerse al tratamiento de sus datos en determinadas circunstancias, incluyendo
              el tratamiento con fines de marketing o cuando el tratamiento se base en un interés legítimo.
            </Derecho>
            <Derecho letra="P" titulo="Portabilidad">
              Recibir sus datos personales en un formato estructurado, de uso común y lectura mecánica,
              y transmitirlos a otro responsable del tratamiento cuando sea técnicamente posible.
            </Derecho>
          </div>

          <div className="mt-6 bg-pink-600/10 border border-pink-600/20 rounded-xl p-4">
            <p className="text-sm font-bold text-foreground mb-1">¿Cómo ejercer sus derechos?</p>
            <p className="text-sm text-zinc-400">
              Envíe su solicitud a{' '}
              <a href={`mailto:${CONTACTO_EMAIL}`} className="text-pink-500 hover:text-pink-400 font-medium">
                {CONTACTO_EMAIL}
              </a>{' '}
              indicando su nombre completo y qué necesita. Responderemos dentro de los{' '}
              <strong className="text-foreground">dos días hábiles</strong> que fija la Ley N° 19.628. También
              puede corregir o borrar en la aplicación las comidas que haya anotado.
            </p>
          </div>
        </Section>

        {/* 8. Seguridad */}
        <Section title="8. Medidas de seguridad">
          <p>
            La comunicación con la página va cifrada (HTTPS). Cada persona entra con su propia contraseña, que
            no podemos ver, y el servidor revisa en cada consulta que solo acceda a lo que le corresponde. Los
            enlaces para crear una contraseña nueva son personales, sirven una sola vez y vencen a los 7 días. Para frenar
            abusos contamos los intentos que llegan desde una misma conexión, sin guardar su dirección IP a la vista.
          </p>
        </Section>

        {/* 9. Cookies */}
        <Section title="9. Cookies y tecnologías de rastreo">
          <p>
            Este sitio web utiliza únicamente <strong className="text-foreground">cookies técnicas
            estrictamente necesarias</strong> para el funcionamiento de la sesión de usuario.
            No utilizamos cookies de publicidad, perfiles de comportamiento ni tecnologías
            de rastreo de terceros (Google Analytics, Meta Pixel u otros). En su dispositivo también se guardan
            el modo claro u oscuro y, mientras entrena, el borrador de la rutina que está anotando.
          </p>
        </Section>

        {/* 10. Modificaciones */}
        <Section title="10. Modificaciones a esta política">
          <p>
            Podemos actualizar esta política de privacidad para reflejar cambios legales o en
            nuestras prácticas. Si el cambio es importante, le avisaremos por correo o
            WhatsApp. La versión vigente siempre estará disponible
            en esta página.
          </p>
        </Section>

        {/* 11. Dónde reclamar */}
        <Section title="11. Dónde reclamar">
          <p>
            Si no respondemos a tiempo o no está de acuerdo con nuestra respuesta, puede reclamar ante el{' '}
            <strong className="text-foreground">juzgado de letras en lo civil</strong> que corresponda a nuestro
            domicilio. Desde el {VIGENCIA_LEY} también podrá hacerlo ante la Agencia de Protección de Datos
            Personales.
          </p>
        </Section>

        <hr className="border-border" />

        <p className="text-xs text-zinc-600 text-center pb-8">
          {GIMNASIO_NOMBRE} · {GIMNASIO_DIRECCION} · {CONTACTO_EMAIL}
          <br />
          Política actualizada en {ACTUALIZADA}
        </p>
      </main>
    </div>
  )
}

// ── Componentes de apoyo ──────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-black text-foreground">{title}</h2>
      <div className="text-zinc-400 text-sm leading-relaxed space-y-3">{children}</div>
    </section>
  )
}

function InfoBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 bg-surface border border-border rounded-xl p-4 space-y-2">
      {children}
    </div>
  )
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 text-sm">
      <span className="text-zinc-500 w-24 shrink-0">{label}:</span>
      <span className="text-foreground">{children}</span>
    </div>
  )
}

function Derecho({ letra, titulo, children }: { letra: string; titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 bg-surface border border-border rounded-xl p-4">
      <div className="w-9 h-9 rounded-full bg-pink-600/15 border border-pink-600/30 flex items-center justify-center text-sm font-black text-pink-500 shrink-0">
        {letra}
      </div>
      <div>
        <div className="text-sm font-bold text-foreground mb-0.5">Derecho de {titulo}</div>
        <div className="text-xs text-zinc-500 leading-relaxed">{children}</div>
      </div>
    </div>
  )
}
