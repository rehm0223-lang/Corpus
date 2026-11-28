// Fichas de detalle: un órgano o un recuerdo.
import { X } from 'lucide-react'
import { api } from '../api'
import { useStore } from '../store'
import { LOBULOS, ORGANOS } from '../three/anatomia'
import { colorRecuerdo } from '../three/Neuronas'

function FichaOrgano({ id }) {
  const o = ORGANOS[id]
  const info = useStore((s) => s.organos[id]) || {}
  return (
    <>
      <div className="ficha-cab"><i style={{ background: o.color }} /><h3>{o.titulo}</h3></div>
      <p className="ficha-func">{info.funcion}</p>
      <div className="ficha-nums">
        <div><b>{info.procesados ?? 0}</b><small>procesados</small></div>
        <div><b>{info.rechazados ?? 0}</b><small>rechazados</small></div>
      </div>
      {info.apagable && (
        <button className={`btn ${info.activo === false ? 'btn-primario' : ''}`} onClick={() => api.alternar(id)}>
          {info.activo === false ? 'Encender' : 'Apagar'}
        </button>
      )}
    </>
  )
}

function FichaRecuerdo({ id }) {
  const r = useStore((s) => s.recuerdos[id])
  if (!r) return <p className="ficha-func">Este recuerdo ya no está en la memoria.</p>
  return (
    <>
      <div className="ficha-cab"><i style={{ background: colorRecuerdo(r) }} /><h3>{r.estado}</h3></div>
      <blockquote>{r.texto}</blockquote>
      <dl className="ficha-datos">
        <dt>Fuente</dt><dd>{r.origen}</dd>
        <dt>Lóbulo</dt><dd>{LOBULOS[r.categoria]?.etiqueta ?? r.categoria}</dd>
        <dt>Confianza</dt><dd>{Math.round(r.confianza * 100)}%</dd>
        {r.motivo && <><dt>Motivo</dt><dd>{r.motivo}</dd></>}
      </dl>
      <ol className="ficha-hist">{r.historial.map((h, i) => <li key={i}>{h}</li>)}</ol>
      <div className="ficha-acciones">
        {r.estado === 'cuarentena' && <button className="btn btn-primario" onClick={() => api.confirmar(id)}>Confirmar</button>}
        {(r.estado === 'sano' || r.estado === 'cuarentena') && <button className="btn" onClick={() => api.refutar(id)}>Es falso</button>}
      </div>
    </>
  )
}

export default function Ficha() {
  const sel = useStore((s) => s.seleccion)
  if (!sel) return null
  return (
    <aside className="ficha">
      <button className="ficha-cerrar" onClick={() => useStore.getState().seleccionar(null)}><X size={16} /></button>
      {sel.tipo === 'organo' ? <FichaOrgano id={sel.id} /> : <FichaRecuerdo id={sel.id} />}
    </aside>
  )
}
