import { api } from '../api'
import { useStore } from '../store'

function Hormona({ nombre, valor, color, ayuda }) {
  const pct = Math.round(Math.min(1.2, valor) * 100)
  return (
    <div className="hormona" title={ayuda}>
      <div className="h-cab"><span>{nombre}</span><b>{pct}%</b></div>
      <div className="h-barra"><i style={{ width: `${Math.min(100, pct)}%`, background: color }} /></div>
    </div>
  )
}

export default function SignosVitales() {
  const sangre = useStore((s) => s.sangre)
  const m = useStore((s) => s.metricas)
  const salud = m.salud ?? 100
  const colorSalud = salud > 75 ? 'var(--ok)' : salud > 45 ? 'var(--ambar)' : 'var(--rojo)'
  const C = 2 * Math.PI * 34

  return (
    <section className="panel vitales">
      <div className="panel-titulo"><span>Estado de la memoria</span>{sangre.durmiendo && <span className="etiqueta-sueno">Durmiendo</span>}</div>
      <div className="vitales-top">
        <div className="anillo-salud">
          <svg viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="34" className="pista" />
            <circle cx="40" cy="40" r="34" className="valor" style={{ stroke: colorSalud, strokeDasharray: `${(salud / 100) * C} ${C}` }} />
          </svg>
          <div><b>{salud}</b><small>salud</small></div>
        </div>
        <div className="hormonas">
          <Hormona nombre="Inflamación" valor={sangre.inflamacion} color="var(--rojo)" ayuda="Sube al detectar una amenaza" />
          <Hormona nombre="Presión" valor={sangre.presion} color="var(--ambar)" ayuda="Memoria usada / capacidad" />
          <Hormona nombre="Fatiga" valor={sangre.fatiga} color="var(--violeta)" ayuda="Recuerdos sin consolidar" />
        </div>
      </div>
      <div className="metricas">
        <div><b>{m.recuerdos_sanos ?? 0}</b><small>sanos</small></div>
        <div className={m.cuarentena ? 'ambar' : ''}><b>{m.cuarentena ?? 0}</b><small>cuarentena</small></div>
        <div><b>{m.anticuerpos ?? 0}</b><small>anticuerpos</small></div>
        <div className={m.veneno_activo ? 'rojo' : ''}><b>{m.veneno_activo ?? 0}</b><small>falsos</small></div>
      </div>
      <button className={`circulacion ${sangre.circulacion ? 'on' : 'off'}`} onClick={() => api.alternar('circulacion')}
              title="Con la circulación apagada los órganos trabajan aislados">
        <span>Circulación entre órganos</span><b>{sangre.circulacion ? 'Activa' : 'Apagada'}</b>
      </button>
    </section>
  )
}
