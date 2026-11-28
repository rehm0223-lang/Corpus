import { useEffect, useState } from 'react'
import { Check, LoaderCircle, Play } from 'lucide-react'
import { api } from '../api'
import { useStore } from '../store'

export default function Guion() {
  const [pasos, setPasos] = useState([])
  const hechos = useStore((s) => s.hechosEscenarios)
  const corriendo = useStore((s) => s.escenarioCorriendo)
  const setCorriendo = useStore((s) => s.setEscenarioCorriendo)

  useEffect(() => { api.escenarios().then(setPasos).catch(() => {}) }, [])

  const correr = async (id) => {
    if (corriendo) return
    setCorriendo(id)
    try { await api.escenario(id) } catch { setCorriendo(null) }
  }
  const siguiente = pasos.find((p) => !hechos[p.id])
  const titulo = (p) => p.titulo.replace(/^\d+\s·\s/, '')

  return (
    <section className="panel guion">
      <div className="panel-titulo">
        <span>Guion</span>
        <span className="contador">{Object.keys(hechos).length}/{pasos.length}</span>
      </div>
      {siguiente && (
        <button className="btn-siguiente" disabled={!!corriendo} onClick={() => correr(siguiente.id)}>
          <span className="play">{corriendo ? <LoaderCircle size={15} className="gira" /> : <Play size={14} fill="currentColor" />}</span>
          <span>{titulo(siguiente)}</span>
        </button>
      )}
      <ol className="pasos">
        {pasos.map((p, i) => (
          <li key={p.id} className={`${hechos[p.id] ? 'hecho' : ''} ${corriendo === p.id ? 'activo' : ''}`}>
            <button onClick={() => correr(p.id)} disabled={!!corriendo}>
              <span className="num">{hechos[p.id] ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
              <span className="txt">{titulo(p)}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
