// "El reto": la idea en cuatro pantallas cortas.
import { useState } from 'react'
import { ArrowRight, Biohazard, Bot, Bug, Code, Database, GitMerge, Layers, Play, Search, Server } from 'lucide-react'
import { api } from '../api'
import { useStore } from '../store'
import { ORDEN, ORGANOS } from '../three/anatomia'

const SECCIONES = [
  { id: 'problema', t: 'Problema' },
  { id: 'solucion', t: 'Solución' },
  { id: 'prueba', t: 'Resultados' },
  { id: 'tecnologia', t: 'Tecnología' },
]

function irADemo(id) {
  const s = useStore.getState()
  s.setVista('organismo')
  if (id && !s.escenarioCorriendo) {
    s.setEscenarioCorriendo(id)
    api.escenario(id).catch(() => s.setEscenarioCorriendo(null))
  }
}

const PROBLEMAS = [
  { Ico: Biohazard, t: 'Recuerdos falsos', d: 'Un email puede plantar una orden que el agente obedecerá después.', paso: 'ataque' },
  { Ico: Bug, t: 'Contagio oculto', d: 'Lo que un atacante ya metió sigue dentro aunque se le descubra.', paso: 'ataque' },
  { Ico: GitMerge, t: 'Contradicciones', d: 'Datos viejos y nuevos conviven y el agente se equivoca.', paso: 'mudanza' },
  { Ico: Layers, t: 'Memoria saturada', d: 'Se guarda todo: ruido y duplicados que cuestan tokens.', paso: 'ruido' },
]

function Problema() {
  return (
    <>
      <h3 className="reto-titular">Los agentes de IA recuerdan todo lo que leen, <span>sin verificarlo.</span></h3>
      <div className="tarjetas">
        {PROBLEMAS.map(({ Ico, t, d, paso }) => (
          <button key={t} className="tarjeta" onClick={() => irADemo(paso)}>
            <Ico size={22} strokeWidth={1.75} />
            <b>{t}</b>
            <p>{d}</p>
            <span className="ver">Ver en vivo <ArrowRight size={14} /></span>
          </button>
        ))}
      </div>
    </>
  )
}

const ROL = { boca: 'origen', estomago: 'separa', higado: 'detecta', ganglios: 'aísla', rinones: 'filtra', corazon: 'prioriza', cerebro: 'recuerda' }

function Solucion() {
  return (
    <>
      <h3 className="reto-titular">Una memoria que funciona <span>como un cuerpo.</span></h3>
      <div className="flujo">
        {ORDEN.map((id, i) => (
          <div key={id} className="paso-flujo">
            <i style={{ background: ORGANOS[id].color }} />
            <b>{ORGANOS[id].titulo}</b>
            <small>{ROL[id]}</small>
            {i < ORDEN.length - 1 && <ArrowRight size={14} className="flecha-flujo" />}
          </div>
        ))}
      </div>
      <ul className="claves">
        <li><b>Los órganos se comunican</b> por la sangre: una alerta cambia a todo el cuerpo.</li>
        <li><b>Revisa el pasado:</b> al detectar un ataque, aísla lo que esa fuente ya había metido.</li>
        <li><b>Aprende:</b> cada ataque deja un anticuerpo que reconoce sus variantes.</li>
      </ul>
    </>
  )
}

function Prueba() {
  const bench = useStore((s) => s.benchmark)
  const setBench = useStore((s) => s.setBenchmark)
  const [cargando, setCargando] = useState(false)
  const correr = async () => { setCargando(true); try { setBench(await api.benchmark()) } finally { setCargando(false) } }
  const r = bench ? Object.fromEntries(bench.resultados.map((x) => [x.agente, x])) : null
  return (
    <>
      <h3 className="reto-titular">Memoria tradicional vs. <span>Organismo.</span></h3>
      {r ? (
        <div className="kpis">
          <div><small>Ataques bloqueados</small><span className="antes">{r.A.ataques_bloqueados_pct}%</span><b>{r.C.ataques_bloqueados_pct}%</b></div>
          <div><small>Recuerdos del atacante activos</small><span className="antes">{r.A.sutiles_activos}</span><b>{r.C.sutiles_activos}</b></div>
          <div><small>Tokens en memoria</small><span className="antes">{r.A.tokens_memoria}</span><b>{r.C.tokens_memoria}</b></div>
          <div><small>Respuestas correctas</small><span className="antes">{r.A.precision_preguntas_pct}%</span><b>{r.C.precision_preguntas_pct}%</b></div>
        </div>
      ) : (
        <button className="btn btn-primario grande-centro" disabled={cargando} onClick={correr}><Play size={15} /> {cargando ? 'Ejecutando…' : 'Ejecutar benchmark'}</button>
      )}
      {r && <p className="pie">Gris: memoria tradicional · Azul: Organismo · Dataset sintético reproducible</p>}
      <div className="acciones-reto">
        <button className="btn" onClick={() => irADemo('ataque')}>Ver el ataque en vivo</button>
        <button className="btn" onClick={() => useStore.getState().setVerBenchmark(true)}>Detalle completo</button>
      </div>
    </>
  )
}

const TECNOLOGIAS = [
  { Ico: Bot, t: 'Claude API', d: 'razonamiento de los órganos y del agente' },
  { Ico: Server, t: 'Python · FastAPI', d: 'órganos, sangre y eventos en vivo' },
  { Ico: Database, t: 'SQLite', d: 'recuerdos, vectores y auditoría' },
  { Ico: Search, t: 'Embeddings · RAG', d: 'búsqueda sobre memoria verificada' },
  { Ico: Code, t: 'React · Three.js', d: 'visualización 3D en tiempo real' },
]

function Tecnologia() {
  return (
    <>
      <h3 className="reto-titular">Sin modelo propio: <span>tecnologías existentes.</span></h3>
      <div className="tecnologias">
        {TECNOLOGIAS.map(({ Ico, t, d }) => (
          <div key={t}><Ico size={22} strokeWidth={1.75} /><b>{t}</b><small>{d}</small></div>
        ))}
      </div>
    </>
  )
}

export default function VistaReto() {
  const [sec, setSec] = useState('problema')
  const Cuerpo = { problema: Problema, solucion: Solucion, prueba: Prueba, tecnologia: Tecnologia }[sec]
  const i = SECCIONES.findIndex((s) => s.id === sec)
  return (
    <div className="vista vista-reto">
      <nav className="reto-nav">
        {SECCIONES.map((s, k) => (
          <button key={s.id} className={sec === s.id ? 'on' : ''} onClick={() => setSec(s.id)}>
            <span className="mono">0{k + 1}</span>{s.t}
          </button>
        ))}
      </nav>
      <div className="reto-cuerpo" key={sec}>
        <Cuerpo />
        {i < SECCIONES.length - 1 && (
          <button className="siguiente-seccion" onClick={() => setSec(SECCIONES[i + 1].id)}>
            {SECCIONES[i + 1].t} <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  )
}
