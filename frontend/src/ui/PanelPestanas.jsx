// «Memoria del agente»: lo que recuerda ahora mismo, y los órganos que se pueden apagar.
import { useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { ORGANOS } from '../three/anatomia'
import { colorRecuerdo } from '../three/Neuronas'

const GRUPOS = [
  ['sano', 'Recuerdos activos'],
  ['cuarentena', 'En cuarentena'],
  ['historico', 'Historial (reemplazados)'],
]

function Memoria() {
  const recuerdos = useStore((s) => s.recuerdos)
  const seleccionar = useStore((s) => s.seleccionar)
  const lista = Object.values(recuerdos).sort((a, b) => b.creado - a.creado)
  if (!lista.length) return <div className="vacio">Todavía no recuerda nada.</div>
  return (
    <div className="memoria">
      {GRUPOS.map(([estado, titulo]) => {
        const rs = lista.filter((r) => r.estado === estado)
        if (!rs.length) return null
        return (
          <div key={estado} className={`lobulo g-${estado}`}>
            <h4>{titulo} <span>{rs.length}</span></h4>
            {rs.map((r) => (
              <button key={r.id} className={`recuerdo r-${r.estado}`} onClick={() => seleccionar({ tipo: 'recuerdo', id: r.id })}>
                <i style={{ background: colorRecuerdo(r) }} />
                <span>{r.texto}</span>
                {r.marcado_veneno && r.estado === 'sano' && <em className="veneno">falso</em>}
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function Organos() {
  const organos = useStore((s) => s.organos)
  const circulacion = useStore((s) => s.sangre.circulacion)
  return (
    <div className="lista-organos">
      {Object.entries(ORGANOS).filter(([id]) => organos[id]?.apagable).map(([id, o]) => {
        const activo = organos[id]?.activo !== false
        return (
          <label key={id} className={`fila-organo ${activo ? '' : 'off'}`}>
            <i style={{ background: o.color }} />
            <b>{o.titulo}</b>
            <span className="interruptor"><input type="checkbox" checked={activo} onChange={() => api.alternar(id)} /><span /></span>
          </label>
        )
      })}
      <label className={`fila-organo ${circulacion ? '' : 'off'}`}>
        <i style={{ background: 'var(--rojo)' }} />
        <b>Sangre (comunicación)</b>
        <span className="interruptor"><input type="checkbox" checked={circulacion} onChange={() => api.alternar('circulacion')} /><span /></span>
      </label>
      <p className="nota">Apaga uno y repite un paso para ver qué pasa sin él.</p>
    </div>
  )
}

export default function PanelPestanas() {
  const [tab, setTab] = useState('memoria')
  const m = useStore((s) => s.metricas)
  const inf = useStore((s) => s.sangre.inflamacion)
  return (
    <section className="panel pestanas">
      <div className="tabs">
        <button className={tab === 'memoria' ? 'on' : ''} onClick={() => setTab('memoria')}>Memoria del agente <span className="cuenta">{m.recuerdos_sanos ?? 0}</span></button>
        <button className={tab === 'organos' ? 'on' : ''} onClick={() => setTab('organos')}>Órganos</button>
      </div>
      {inf > 0.05 && (
        <div className="alerta-sangre"><span>Alerta en el cuerpo</span><div className="h-barra"><i style={{ width: `${Math.round(inf * 100)}%`, background: 'var(--rojo)' }} /></div></div>
      )}
      <div className="tab-cuerpo">{tab === 'memoria' ? <Memoria /> : <Organos />}</div>
    </section>
  )
}
