/**
 * Correos de la app, con Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Necesita RESEND_API_KEY en Vercel y el dominio pinklinegym.com verificado en Resend.
 * Sin la clave no se manda nada y la administración avisa por WhatsApp.
 */
const PAGINA    = 'https://pinklinegym.com'
const REMITENTE = 'Pinkline <hola@pinklinegym.com>'

const escapar = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

/** Los estilos van en cada etiqueta y con tablas porque Gmail y Outlook ignoran lo demás. */
export function correoAceptada(nombreCompleto) {
  const nombre = nombreCompleto.trim().split(/\s+/)[0]
  const letra  = "font-family:Figtree,'Helvetica Neue',Helvetica,Arial,sans-serif;"
  return {
    subject: 'Ya puedes entrar a la app de Pinkline',
    text: `Hola, ${nombre}.\n\nAceptamos tu solicitud. Ya puedes entrar a la app con este correo y la contraseña que creaste:\n${PAGINA}/login\n\n`
      + 'Para tenerla como app, agrégala a la pantalla de inicio de tu celular.\n\nSi no pediste acceso a Pinkline, avísale al gimnasio.',
    html: `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>Ya puedes entrar</title></head>
<body style="margin:0;padding:0;background:#fdeff7;">
<div style="display:none;max-height:0;overflow:hidden;">Aceptamos tu solicitud. Entra con tu correo y tu contraseña.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdeff7;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:24px;">
<tr><td align="center" bgcolor="#f77cc8" style="background:#f77cc8;border-radius:24px 24px 0 0;padding:32px 24px;"><img src="${PAGINA}/iconos/correo-logo.png" width="150" alt="Pinkline" style="display:block;border:0;width:150px;height:auto;${letra}font-size:28px;font-weight:800;color:#210a1a;"></td></tr>
<tr><td style="padding:32px 28px 8px;${letra}color:#210a1a;">
<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;font-weight:800;letter-spacing:-0.02em;">${escapar(nombre)}, ya puedes entrar</h1>
<p style="margin:0 0 24px;font-size:17px;line-height:1.5;">Aceptamos tu solicitud. Entra a la app con este correo y la contraseña que creaste.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#e2005c" style="background:#e2005c;border-radius:28px;"><a href="${PAGINA}/login" style="display:block;padding:17px 24px;${letra}font-size:17px;font-weight:700;color:#ffffff;text-decoration:none;">Entrar a la app</a></td></tr></table>
</td></tr>
<tr><td style="padding:24px 28px 32px;${letra}color:#6b4560;font-size:15px;line-height:1.5;">
<p style="margin:0 0 12px;">Tenla a mano: en iPhone, ábrela en Safari, toca Compartir y Agregar a inicio. En Android, abre el menú de Chrome y toca Agregar a pantalla principal.</p>
<p style="margin:0;">Si no pediste acceso a Pinkline, avísale al gimnasio.</p>
</td></tr></table>
<p style="margin:18px 0 0;${letra}font-size:13px;color:#6b4560;">Pinkline, gimnasio para mujeres en Pudahuel</p>
</td></tr></table></body></html>`,
  }
}

/** Le avisa a la alumna que ya puede entrar. Devuelve true si el correo salió; nunca lanza un error. */
export async function avisarAceptada({ nombre, email }) {
  if (!process.env.RESEND_API_KEY) return false
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: REMITENTE, to: [email], ...correoAceptada(nombre) }),
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) console.error('No se pudo mandar el correo de acceso:', r.status)
    return r.ok
  } catch (e) {
    console.error('No se pudo mandar el correo de acceso:', e.name)
    return false
  }
}
