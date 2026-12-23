'use client'
import { DIAS_LABEL } from '@/lib/constants'
import Historial from './Historial'
import SeccionDieta from './SeccionDieta'
import { edad, fechaLarga, tipoTexto } from './util'

function Dato({ titulo, valor, ancho }) {
  return <div className={ancho ? 'a' : undefined}><span>{titulo}</span><b>{valor || '—'}</b></div>
}

/** Contenido de la ficha de una alumna, igual para administración y coaches. `soloVer`: quien la cubre por unos días. */
export default function FichaDatos({ alumna, horarios, sesiones, soloVer = false, onCambiarHorario }) {
  return (
    <>
      <section className="sec">
        <h2 className="h3">Horario semanal{onCambiarHorario && <button type="button" className="lk" onClick={onCambiarHorario}>Cambiar</button>}</h2>
        {horarios.length ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {horarios.map(h => (
              <span key={h.id} className="caja" style={{ padding: '8px 14px' }} title={tipoTexto(h.tipo)}><b>{DIAS_LABEL[h.dia]}</b> {h.hora?.slice(0, 5)}</span>
            ))}
          </div>
        ) : <p className="g">Todavía no tiene días asignados.</p>}
      </section>

      <section className="sec">
        <h2 className="h3">En el gimnasio</h2>
        <div className="dl">
          <Dato titulo="Coach" valor={alumna.coach?.nombre} />
          <Dato titulo="Desde" valor={fechaLarga(alumna.created_at)} />
          {alumna.vencimiento_plan && <Dato titulo="Vencimiento del plan" valor={fechaLarga(alumna.vencimiento_plan)} ancho />}
          <Dato titulo="Objetivos" valor={alumna.objetivos} ancho />
          <Dato titulo="Restricciones médicas" valor={alumna.restricciones_medicas} ancho />
        </div>
      </section>
      <SeccionDieta alumnoId={alumna.id} nombre={alumna.nombre} soloVer={soloVer} />
      <section className="sec">
        <h2 className="h3">Datos personales</h2>
        <div className="dl">
          <Dato titulo="RUT" valor={alumna.rut} />
          <Dato titulo="Teléfono" valor={alumna.telefono} />
          <Dato titulo="Correo" valor={alumna.email} ancho />
          <Dato titulo="Dirección" valor={alumna.direccion} />
          <Dato titulo="Nacimiento" valor={alumna.fecha_nacimiento && fechaLarga(alumna.fecha_nacimiento)} />
          {alumna.fecha_nacimiento && edad(alumna.fecha_nacimiento) < 18 && (
            <Dato titulo="Menor de edad: quién autoriza" ancho
              valor={alumna.apoderado_nombre ? `${alumna.apoderado_nombre} · ${alumna.apoderado_telefono}` : 'Falta la autorización de su madre, padre o representante'} />
          )}
          <Dato titulo="Contacto de emergencia" valor={alumna.contacto_emergencia} />
          <Dato titulo="Su teléfono" valor={alumna.telefono_emergencia} />
        </div>
      </section>
      <section className="sec">
        <h2 className="h3">Historial de rutinas</h2>
        <Historial sesiones={sesiones} />
      </section>
    </>
  )
}
