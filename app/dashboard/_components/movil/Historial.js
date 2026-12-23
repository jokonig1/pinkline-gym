'use client'
import { useState } from 'react'
import { Icono } from './ui'
import { MES_LARGO, mayus, plural } from './util'

/** Historial de rutinas agrupado por mes; cada una se despliega con sus series. */
export default function Historial({ sesiones }) {
  const [abierta, setAbierta] = useState(null)
  if (!sesiones.length) return <p className="g">Aún no hay rutinas registradas.</p>
  const meses = [...new Set(sesiones.map(s => s.fecha.slice(0, 7)))]

  return meses.map(mes => {
    const deMes = sesiones.filter(s => s.fecha.startsWith(mes))
    return (
      <div key={mes}>
        <p className="g" style={{ margin: '14px 0 0', fontWeight: 600 }}>
          {mayus(MES_LARGO[mes.slice(5) - 1])} {mes.slice(0, 4)}, {plural(deMes.length, 'rutina')}
        </p>
        {deMes.map(s => (
          <div key={s.id}>
            <button type="button" className="row" aria-expanded={abierta === s.id} onClick={() => setAbierta(abierta === s.id ? null : s.id)}>
              <span className="num" style={{ width: 42, height: 42, borderRadius: 21 }}>{+s.fecha.slice(8)}</span>
              <span className="m"><b>{s.rutina_nombre}</b><span>{plural((s.ejercicios || []).length, 'ejercicio')}</span></span>
              <Icono n={abierta === s.id ? 'up' : 'down'} s={20} />
            </button>
            {abierta === s.id && (
              <div style={{ padding: '8px 0 12px 54px' }}>
                {(s.ejercicios || []).map((e, i) => (
                  <p key={i} style={{ marginBottom: 8 }}>
                    <b style={{ fontWeight: 600 }}>{e.nombre}</b><br />
                    <span className="g">{e.series?.length ? e.series.map(x => `${x.peso ? `${x.peso} kg` : '—'} × ${x.reps || '—'}`).join(' · ') : 'Sin series anotadas'}</span>
                  </p>
                ))}
                {s.notas && <p className="g">{s.notas}</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    )
  })
}
