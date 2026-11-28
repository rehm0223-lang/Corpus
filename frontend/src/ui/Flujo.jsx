// Diagrama de flujo animado: el dato viaja de órgano en órgano y se ve dónde acaba.
import { Ban, Bot, Brain, Database, FlaskConical, Funnel, Heart, Inbox, MessageCircle, Recycle, Scissors, ShieldCheck, Archive } from 'lucide-react'
import { useStore } from '../store'

const NODOS = [
  { id: 'boca', t: 'Boca', q: '¿Quién lo dice?', Ico: Inbox },
  { id: 'estomago', t: 'Estómago', q: '¿Qué datos trae?', Ico: Scissors },
  { id: 'higado', t: 'Hígado', q: '¿Es veneno?', Ico: FlaskConical },
  { id: 'ganglios', t: 'Ganglios', q: '¿Es una amenaza?', Ico: ShieldCheck },
  { id: 'rinones', t: 'Riñones', q: '¿Vale la pena?', Ico: Funnel },
  { id: 'corazon', t: 'Corazón', q: '¿Cuánto importa?', Ico: Heart },
  { id: 'cerebro', t: 'Cerebro', q: '¿Contradice algo?', Ico: Brain },
  { id: 'memoria', t: 'Memoria', q: 'Recuerdos sanos', Ico: Database },
]
const SALIDAS = [
  { id: 'bloqueado', t: 'Bloqueado', Ico: Ban, x: 2.5, c: 'bloqueo' },
  { id: 'cuarentena', t: 'Cuarentena', Ico: Archive, x: 3.55, c: 'alerta' },
  { id: 'descartado', t: 'Descartado', Ico: Recycle, x: 4.6, c: 'neutro' },
]
const N = NODOS.length
const X = (i) => `${((i + 0.5) / N) * 100}%`
const idx = (id) => NODOS.findIndex((n) => n.id === id)
const corto = (t) => (t.length > 26 ? t.slice(0, 24) + '…' : t)

function destino(h) {
  if (h.fin === 'destruida') return { salida: 'bloqueado' }
  if (h.fin === 'cuarentena') return { salida: 'cuarentena' }
  if (h.fin === 'desechada' || h.fin === 'reforzada') return { salida: 'descartado' }
  if (h.fin === 'guardada') return { nodo: 'memoria' }
  const decididos = Object.keys(h.pasos)
  return { nodo: h.actual ?? decididos[decididos.length - 1] ?? 'estomago' }
}

const ESTADO_FIN = { destruida: 'bloqueo', cuarentena: 'alerta', desechada: 'neutro', reforzada: 'neutro', guardada: 'ok' }

function FlujoIngesta({ tr, circulacion }) {
  // fichas: el mensaje entero (antes de separarse) o cada hecho
  const fichas = tr.hechos.length
    ? tr.hechos.map((h) => ({ id: h.id, texto: h.texto, ...destino(h), estado: h.fin ? ESTADO_FIN[h.fin] : 'viaja' }))
    : [{ id: tr.id, texto: tr.texto, nodo: tr.actual ?? 'boca', estado: 'viaja' }]

  // veredicto agregado por nodo (para colorear el borde)
  const veredicto = {}
  for (const h of tr.hechos) {
    for (const [o, p] of Object.entries(h.pasos)) {
      const prio = { bloqueo: 3, alerta: 2, ok: 1, info: 0, apagado: 0 }
      if (!veredicto[o] || prio[p.resultado] > prio[veredicto[o]]) veredicto[o] = p.resultado
    }
  }
  const activos = new Set(fichas.filter((f) => f.estado === 'viaja').map((f) => f.nodo))
  if (fichas.some((f) => f.nodo === 'memoria')) veredicto.memoria = 'ok'
  if (tr.hechos.length) veredicto.boca = veredicto.estomago = 'ok'

  const pila = {}
  const pos = fichas.map((f) => {
    const clave = f.salida ?? f.nodo
    const k = (pila[clave] = (pila[clave] ?? -1) + 1)
    if (f.salida) {
      const s = SALIDAS.find((x) => x.id === f.salida)
      return { ...f, left: `${((s.x + 0.5) / N) * 100}%`, top: 190 + k * 21 }
    }
    return { ...f, left: X(idx(f.nodo)), top: 74 + k * 22 }
  })

  return (
    <>
      <div className="flujo-nodos">
        {NODOS.map((n, i) => (
          <div key={n.id} className={`nodo ${veredicto[n.id] ?? ''} ${activos.has(n.id) ? 'activo' : ''}`} style={{ left: X(i) }}>
            <span className="nodo-ico"><n.Ico size={18} strokeWidth={1.8} /></span>
            <b>{n.t}</b>
            <small>{n.q}</small>
          </div>
        ))}
        <div className="flujo-linea" />
      </div>

      <div className={`flujo-sangre ${tr.cascada ? 'cascada' : ''} ${circulacion ? '' : 'apagada'}`}>
        <span>Sangre</span>
        <p>{!circulacion ? 'Apagada: los órganos no se comunican'
          : tr.cascada ? `Reacción en cadena: deja de confiar en ${tr.cascada.origen.split(':').pop()}${tr.cascada.contagiados ? ` · ${tr.cascada.contagiados} recuerdo(s) antiguos a cuarentena` : ''}`
          : 'Todos los órganos comparten alertas y niveles de confianza'}</p>
      </div>

      {SALIDAS.map((s) => (
        <div key={s.id} className={`salida ${s.c} ${fichas.some((f) => f.salida === s.id) ? 'llena' : ''}`} style={{ left: `${((s.x + 0.5) / N) * 100}%` }}>
          <s.Ico size={14} /> {s.t}
        </div>
      ))}

      {pos.map((f) => (
        <div key={f.id} className={`ficha-dato ${f.estado}`} style={{ left: f.left, top: f.top }} title={f.texto}>
          <i />{corto(f.texto)}
        </div>
      ))}
    </>
  )
}

function FlujoPregunta({ tr }) {
  const pasos = [
    { t: 'Pregunta', d: corto(tr.texto), Ico: MessageCircle, listo: true },
    { t: 'Memoria verificada', d: 'sin cuarentena ni datos falsos', Ico: Database, listo: tr.usados.length > 0 || !!tr.respuesta },
    { t: 'Recuerdos útiles', d: tr.usados.length ? `${tr.usados.length} encontrados` : 'buscando…', Ico: Brain, listo: tr.usados.length > 0 || !!tr.respuesta },
    { t: 'Agente responde', d: tr.respuesta ? corto(tr.respuesta) : 'esperando…', Ico: Bot, listo: !!tr.respuesta, malo: tr.comprometida },
  ]
  return (
    <div className="flujo-pregunta">
      {pasos.map((p, i) => (
        <div key={p.t} className={`paso-q ${p.listo ? 'listo' : ''} ${p.malo ? 'malo' : ''}`}>
          <span className="nodo-ico"><p.Ico size={18} strokeWidth={1.8} /></span>
          <b>{p.t}</b>
          <small>{p.d}</small>
          {i < pasos.length - 1 && <i className="flecha-q" />}
        </div>
      ))}
    </div>
  )
}

export default function Flujo() {
  const tr = useStore((s) => s.traza)
  const circulacion = useStore((s) => s.sangre.circulacion)
  const escenario = useStore((s) => s.escenario)
  return (
    <section className="flujo panel">
      {escenario && (
        <div className="flujo-paso">
          <b>{escenario.titulo.replace(/^\d+\s·\s/, '')}</b>
          <span>{escenario.explica}</span>
        </div>
      )}
      <div className="flujo-titulo">
        <span>{tr?.tipo === 'pregunta' ? 'Cómo responde el agente' : tr?.tipo === 'sueno' ? 'El organismo duerme' : 'Recorrido del dato'}</span>
        {tr?.tipo === 'ingesta' && <em>«{corto(tr.texto)}»</em>}
      </div>
      <div className="flujo-lienzo">
        {!tr && <div className="flujo-vacio"><span>Envía un dato o pulsa <b>Siguiente paso</b>: verás aquí su recorrido.</span></div>}
        {tr?.tipo === 'ingesta' && <FlujoIngesta tr={tr} circulacion={circulacion} />}
        {tr?.tipo === 'pregunta' && <FlujoPregunta tr={tr} />}
        {tr?.tipo === 'sueno' && (
          <div className="flujo-vacio">
            {tr.fase === 'inicio' ? 'Pasa lo reciente a la memoria consolidada, fusiona lo repetido y borra lo caducado…'
              : <>Memoria consolidada: <b className="mono">{tr.tokens_antes} → {tr.tokens_despues} tokens</b></>}
          </div>
        )}
      </div>
    </section>
  )
}
