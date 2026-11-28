import { useEffect, useState } from 'react'
import { conectar } from './api'
import Escena from './three/Escena'
import BarraSuperior from './ui/BarraSuperior'
import Guion from './ui/Guion'
import Chat from './ui/Chat'
import Recorrido from './ui/Recorrido'
import PanelPestanas from './ui/PanelPestanas'
import Ficha from './ui/Fichas'
import Benchmark from './ui/Benchmark'
import { BannerEscenario } from './ui/Superposiciones'
import VistaReto from './ui/VistaReto'
import VistaDatos from './ui/VistaDatos'
import { useStore } from './store'

// La base de datos se muestra aparte, en su propia pestaña del navegador: http://localhost:8000/#datos
function useRuta() {
  const [ruta, setRuta] = useState(location.hash)
  useEffect(() => {
    const f = () => setRuta(location.hash)
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return ruta
}

export default function App() {
  const ruta = useRuta()
  useEffect(() => (ruta === '#datos' ? undefined : conectar()), [ruta])
  const inflamado = useStore((s) => s.sangre.inflamacion > 0.35)
  const durmiendo = useStore((s) => s.sangre.durmiendo)
  const vista = useStore((s) => s.vista)

  if (ruta === '#datos') {
    return (
      <div className="app app-datos">
        <header className="barra"><div className="marca"><div className="logo"><span /></div><h1>Organismo · Base de datos</h1></div></header>
        <VistaDatos />
      </div>
    )
  }

  return (
    <div className={`app ${inflamado ? 'inflamado' : ''} ${durmiendo ? 'durmiendo' : ''} vista-${vista}`}>
      <Escena />
      <BarraSuperior />
      {vista === 'organismo' ? (
        <>
          <aside className="col col-izq">
            <Guion />
            <Chat />
          </aside>
          <aside className="col col-der">
            <Recorrido />
            <PanelPestanas />
          </aside>
          <BannerEscenario />
          <Ficha />
        </>
      ) : <VistaReto />}
      <Benchmark />
    </div>
  )
}
