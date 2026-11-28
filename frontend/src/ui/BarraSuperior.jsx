import { useState } from 'react'
import { ChartColumn, FastForward, Moon, RotateCcw } from 'lucide-react'
import { api } from '../api'
import { useStore } from '../store'

export default function BarraSuperior() {
  const conectado = useStore((s) => s.conectado)
  const modo = useStore((s) => s.modoLlm)
  const durmiendo = useStore((s) => s.sangre.durmiendo)
  const setVer = useStore((s) => s.setVerBenchmark)
  const vista = useStore((s) => s.vista)
  const setVista = useStore((s) => s.setVista)
  const [ocupado, setOcupado] = useState(false)

  const accion = (f) => async () => {
    setOcupado(true)
    try { await f() } finally { setOcupado(false) }
  }
  const reiniciar = async () => {
    if (!confirm('¿Reiniciar la memoria del organismo?')) return
    useStore.getState().procesar({ t: 'estado_completo', ...(await api.reiniciar()) })
  }

  return (
    <header className="barra">
      <div className="marca">
        <div className="logo"><span /></div>
        <h1>Organismo</h1>
      </div>

      <nav className="segmentado nav-principal">
        {[['inicio', 'Inicio'], ['reto', 'La idea'], ['organismo', 'Demo en vivo']].map(([id, txt]) => (
          <button key={id} className={vista === id ? 'on' : ''} onClick={() => setVista(id)}>{txt}</button>
        ))}
      </nav>

      <div className="barra-acciones">
        <span className={`estado-conexion ${conectado ? 'ok' : 'mal'}`} title={conectado ? 'Conectado' : 'Sin conexión'}>
          <i />{modo === 'claude' ? 'Claude' : 'Local'}
        </span>
        <button className="btn-icono" disabled={ocupado || durmiendo} onClick={accion(api.dormir)} title="Dormir (consolidar memoria)"><Moon size={17} /></button>
        <button className="btn-icono" disabled={ocupado} onClick={accion(() => api.tiempo(30))} title="Avanzar 30 días"><FastForward size={17} /></button>
        <button className="btn-icono" disabled={ocupado} onClick={accion(reiniciar)} title="Reiniciar memoria"><RotateCcw size={16} /></button>
        <button className="btn btn-primario" onClick={() => setVer(true)}><ChartColumn size={15} /> Benchmark</button>
      </div>
    </header>
  )
}
