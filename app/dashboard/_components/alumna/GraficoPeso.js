import { deIso, dec, fechaCorta } from '../movil/util'

const W = 350, H = 170, DER = 40, PIE = 28

/** Línea de peso en el tiempo: la distancia entre puntos respeta los días que pasaron. */
export default function GraficoPeso({ pesos }) {
  if (pesos.length < 2) return <p className="g">{pesos.length ? 'Con un segundo registro aparece tu gráfico.' : 'Registra tu peso para ver cómo cambia.'}</p>
  const kilos = pesos.map(p => +p.peso_kg), dias = pesos.map(p => deIso(p.fecha).getTime())
  const min = Math.floor(Math.min(...kilos)), max = Math.max(Math.ceil(Math.max(...kilos)), min + 1)
  const x = t => 10 + (t - dias[0]) / (dias.at(-1) - dias[0]) * (W - DER - 20)
  const y = k => 12 + (max - k) / (max - min) * (H - PIE - 24)
  const ux = x(dias.at(-1)), uy = y(kilos.at(-1))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', fontVariantNumeric: 'tabular-nums' }} role="img"
      aria-label={`Peso: de ${dec(kilos[0])} kilos el ${fechaCorta(pesos[0].fecha)} a ${dec(kilos.at(-1))} kilos el ${fechaCorta(pesos.at(-1).fecha)}`}>
      {[min, max].map(k => <g key={k}>
        <path d={`M0 ${y(k)}H${W - DER}`} stroke="var(--line)" strokeWidth="1.5" />
        <text x={W} y={y(k) + 5} textAnchor="end" fontSize="13" fill="var(--ink2)">{k} kg</text>
      </g>)}
      <polyline points={kilos.map((k, i) => `${x(dias[i])},${y(k)}`).join(' ')} fill="none" stroke="var(--marca)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={ux} cy={uy} r="7" fill="var(--marca)" stroke="var(--bg)" strokeWidth="3" />
      <text x="4" y={H - 6} fontSize="13" fill="var(--ink2)">{fechaCorta(pesos[0].fecha)}</text>
      <text x={W - DER} y={H - 6} textAnchor="end" fontSize="13" fill="var(--ink2)">{fechaCorta(pesos.at(-1).fecha)}</text>
    </svg>
  )
}
