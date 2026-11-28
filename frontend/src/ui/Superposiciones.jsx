// Capas sobre el 3D para el público: narrador, paso actual, sueño y aviso de anticuerpo.
import { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { ahora, useStore } from '../store'
import { ORGANOS } from '../three/anatomia'

function useReloj(ms = 250) {
  const [, set] = useState(0)
  useEffect(() => {
    const i = setInterval(() => set((x) => x + 1), ms)
    return () => clearInterval(i)
  }, [ms])
  return ahora()
}

const COLOR = { peligro: 'var(--rojo)', cascada: 'var(--violeta)', alerta: 'var(--ambar)', ok: 'var(--ok)', info: 'var(--primario)' }

export function Narrador() {
  const t = useReloj()
  const n = useStore((s) => s.narrador)
  const consulta = useStore((s) => s.consulta)
  let item = null
  if (consulta?.fase === 'fin' && t - consulta.t < 8 && (!n || consulta.t > n.tLocal)) {
    item = { quien: 'Agente', texto: consulta.respuesta, nivel: consulta.comprometida ? 'peligro' : 'ok' }
  } else if (n && t - n.tLocal < 6 && n.nivel !== 'info') {
    item = { quien: ORGANOS[n.organo]?.titulo ?? 'Sangre', texto: n.texto, nivel: n.nivel }
  }
  if (!item) return null
  return (
    <div className="narrador" key={item.texto} style={{ '--c': COLOR[item.nivel] ?? COLOR.info }}>
      <small>{item.quien}</small>
      <p>{item.texto}</p>
    </div>
  )
}

export function BannerEscenario() {
  const t = useReloj(500)
  const e = useStore((s) => s.escenario)
  const corriendo = useStore((s) => s.escenarioCorriendo)
  if (!e || (!corriendo && t - e.t > 10)) return null
  return (
    <div className="banner-escenario">
      <h2>{e.titulo.replace(/^\d+\s·\s/, '')}</h2>
      <p>{e.explica}</p>
    </div>
  )
}

export function Sueno() {
  const t = useReloj(500)
  const s = useStore((st) => st.sueno)
  const durmiendo = useStore((st) => st.sangre.durmiendo)
  if (!s) return null
  if (s.fase === 'inicio' && durmiendo) return <div className="sueno-card">Consolidando memoria…</div>
  if (s.fase === 'fin' && t - s.t < 8) {
    return (
      <div className="sueno-card">
        <span>Memoria consolidada</span>
        <b className="mono">{s.tokens_antes} → {s.tokens_despues} tokens</b>
      </div>
    )
  }
  return null
}

export function AvisoAnticuerpo() {
  const t = useReloj(400)
  const a = useStore((s) => s.ultimoAnticuerpo)
  if (!a || t - a.t > 4) return null
  return (
    <div className="aviso-ab">
      <ShieldCheck size={18} />
      <span>{a.accion === 'nuevo' ? 'Nuevo anticuerpo creado' : 'Ataque reconocido por un anticuerpo'}</span>
    </div>
  )
}

export function Leyenda() {
  const items = [['var(--primario)', 'Sano'], ['var(--ambar)', 'Cuarentena'], ['var(--violeta)', 'Histórico'], ['var(--rojo)', 'Amenaza']]
  return (
    <div className="leyenda">
      {items.map(([c, t]) => <span key={t}><i style={{ background: c }} />{t}</span>)}
    </div>
  )
}
