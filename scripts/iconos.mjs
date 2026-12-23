// Crea los íconos de la pantalla de inicio a partir del logo original.
// Uso, desde la carpeta del proyecto:  node scripts/iconos.mjs
import { mkdir, readFile } from 'node:fs/promises'
import sharp from 'sharp'

const ROSADO = '#e2005c'
const original = await readFile('public/imagenes pinkline/Pinkline-iso-rosado.svg', 'utf8')
// Blanco, y con un borde fino para que las líneas se lean en tamaño chico.
const blanco = original.replace(`fill: ${ROSADO};`, 'fill: #fff; stroke: #fff; stroke-width: 3px;')
const logo = await sharp(Buffer.from(blanco), { density: 400 }).trim().png().toBuffer()

// alto: cuánto ocupa el logo. El adaptable va más chico porque Android lo recorta en círculo.
async function icono(archivo, px, alto) {
  const input = await sharp(logo).resize({ height: Math.round(px * alto) }).toBuffer()
  await sharp({ create: { width: px, height: px, channels: 3, background: ROSADO } })
    .composite([{ input, gravity: 'centre' }]).png().toFile(archivo)
}

await mkdir('public/iconos', { recursive: true })
await icono('public/apple-touch-icon.png', 180, 0.68)
await icono('public/iconos/icono-192.png', 192, 0.68)
await icono('public/iconos/icono-512.png', 512, 0.68)
await icono('public/iconos/icono-adaptable-512.png', 512, 0.58)

// Silueta blanca y transparente: la que Android muestra arriba, junto a la hora, cuando llega un aviso.
await sharp(logo).resize({ width: 96, height: 96, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png().toFile('public/iconos/aviso-96.png')

// Logo para los correos: los programas de correo no muestran SVG.
await sharp('public/imagenes pinkline/Pinkline.svg', { density: 300 }).trim().resize({ width: 320 }).png().toFile('public/iconos/correo-logo.png')
