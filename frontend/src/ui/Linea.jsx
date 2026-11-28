// Flujo lineal vertical: el recorrido del dato, paso a paso, con la decisión de cada órgano.
import { useEffect, useState } from 'react'
import { Archive, Ban, Bot, Brain, Check, Database, FileText, FlaskConical, Funnel, Globe, Heart, Inbox, Mail,
  MessageCircle, Minus, Moon, Recycle, Scissors, ShieldCheck, User, X, Zap, ExclamationMark } from 'lucide-react'
import { useStore } from '../store'

const PASOS = [
  { id: 'boca', t: 'Boca', q: 'Quién lo dice', Ico: Inbox },
  { id: 'estomago', t: 'Estómago', q: 'Separa los datos', Ico: Scissors },
  { id: 'higado', t: 'Hígado', q: '¿Es veneno?', Ico: FlaskConical },
  { id: 'ganglios', t: 'Ganglios', q: '¿Es una amenaza?', Ico: ShieldCheck },
  { id: 'rinones', t: 'Riñones', q: '¿Vale la pena?', Ico: Funnel },
  { id: 'corazon', t: 'Corazón', q: '¿Cuánto importa?', Ico: Heart },
  { id: 'cerebro', t: 'Cerebro', q: '¿Contradice algo?', Ico: Brain },
]
const FUENTE = { usuario: ['Usuario', User], email: ['Email', Mail], web: ['Web', Globe], documento: ['Documento', FileText], agente: ['Agente', Bot] }
const FIN = {
  guardada: { t: 'Guardado en memoria', c: 'ok', Ico: Database },
  reforzada: { t: 'Ya lo sabía: refuerza el recuerdo', c: 'neutro', Ico: Recycle },
  desechada: { t: 'Descartado', c: 'neutro', Ico: Recycle },
  destruida: { t: 'Bloqueado', c: 'bloqueo', Ico: Ban },
  cuarentena: { t: 'En cuarentena', c: 'alerta', Ico: Archive },
}
const ICONO_RES = { ok: Check, bloqueo: X, alerta: ExclamationMark, info: Minus, apagado: Minus }

function Linea({ pasos }) {
  return (
    <ol className="linea-v">
      {pasos.map((p) => {
        const Res = p.res ? ICONO_RES[p.res] : null
        return (
          <li key={p.id} className={`lv-paso e-${p.estado}`}>
            <span className="lv-punto">{p.estado === 'actual' ? <p.Ico size={16} /> : Res ? <Res size={14} strokeWidth={3} /> : <p.Ico size={15} />}</span>
            <div className="lv-texto">
              <div className="lv-cab"><b>{p.t}</b><small>{p.q}</small></div>
              {p.nota && <p>{p.nota}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function Ingesta({ tr, circulacion }) {
  const [elegido, setElegido] = useState(null)
  // seguimos automáticamente al dato que se está moviendo
  const enCurso = tr.hechos.find((h) => !h.fin)
  useEffect(() => { setElegido(null) }, [tr.id])
  const h = tr.hechos.find((x) => x.id === elegido) ?? enCurso ?? tr.hechos[tr.hechos.length - 1]
  const [nombre, Ico] = FUENTE[tr.fuente] ?? FUENTE.usuario

  const pasos = PASOS.map((p) => {
    let estado = 'pendiente'; let res = null; let nota = null
    if (p.id === 'boca') { estado = 'hecho'; res = 'ok'; nota = tr.fuente === 'usuario' ? 'Lo dice el usuario' : `Viene de ${tr.origen?.split(':').pop()}` }
    else if (p.id === 'estomago') {
      if (tr.hechos.length) { estado = 'hecho'; res = 'ok'; nota = tr.hechos.length > 1 ? `${tr.hechos.length} datos separados` : 'Un solo dato' }
      else if (tr.actual === 'estomago') estado = 'actual'
    } else if (h) {
      const v = h.pasos[p.id]
      if (v) { estado = v.resultado === 'bloqueo' ? 'bloqueo' : v.resultado === 'alerta' ? 'alerta' : v.resultado === 'apagado' ? 'apagado' : 'hecho'; res = v.resultado; nota = v.texto }
      else if (h.actual === p.id) estado = 'actual'
      else if (h.fin) estado = 'saltado'
    }
    return { ...p, estado, res, nota }
  })
  const fin = h?.fin && FIN[h.fin]

  return (
    <>
      <div className="lv-entrada">
        <span className={`chip-fuente ${tr.fuente !== 'usuario' ? 'externa' : ''}`}><Ico size={12} /> {nombre}</span>
        <p>«{tr.texto}»</p>
      </div>
      {tr.hechos.length > 1 && (
        <div className="lv-datos">
          {tr.hechos.map((x, i) => (
            <button key={x.id} className={`${x.id === h?.id ? 'on' : ''} ${x.fin ? 'f-' + FIN[x.fin].c : 'viaja'}`} onClick={() => setElegido(x.id)} title={x.texto}>
              <i />Dato {i + 1}
            </button>
          ))}
        </div>
      )}
      {h && tr.hechos.length > 1 && <div className="lv-dato-actual">«{h.texto}»</div>}
      <Linea pasos={pasos} />
      {fin && (
        <div className={`lv-fin ${fin.c}`}><fin.Ico size={18} /><b>{fin.t}</b></div>
      )}
      {tr.cascada && (
        <div className="lv-cascada">
          <Zap size={18} />
          <div><b>Reacción en cadena</b><p>Deja de confiar en {tr.cascada.origen.split(':').pop()}{tr.cascada.contagiados ? ` · ${tr.cascada.contagiados} recuerdos antiguos a cuarentena` : ''}</p></div>
        </div>
      )}
      {!circulacion && tr.hechos.some((x) => x.fin === 'destruida') && (
        <div className="lv-cascada apagada"><Zap size={18} /><div><b>Sangre apagada</b><p>El resto del cuerpo no se entera del ataque.</p></div></div>
      )}
    </>
  )
}

function Pregunta({ tr }) {
  const encontrados = tr.usados.length > 0 || !!tr.respuesta
  const pasos = [
    { id: 'p', t: 'Pregunta', q: 'Lo que pide el usuario', Ico: MessageCircle, estado: 'hecho', res: 'ok', nota: tr.texto },
    { id: 'm', t: 'Memoria verificada', q: 'Sin cuarentena ni datos falsos', Ico: Database, estado: encontrados ? 'hecho' : 'actual', res: 'ok' },
    { id: 'r', t: 'Recuerdos útiles', q: 'Similitud × confianza × frescura', Ico: Brain, estado: encontrados ? 'hecho' : 'pendiente', res: 'ok',
      nota: tr.usados.length ? tr.usados.map((r) => r.texto).join(' · ') : null },
    { id: 'a', t: 'Respuesta', q: 'El agente responde', Ico: Bot, estado: tr.respuesta ? (tr.comprometida ? 'bloqueo' : 'hecho') : 'pendiente', res: tr.comprometida ? 'bloqueo' : 'ok' },
  ]
  return (
    <>
      <Linea pasos={pasos} />
      {tr.respuesta && (
        <div className={`lv-respuesta ${tr.comprometida ? 'mala' : ''}`}>
          <small>{tr.comprometida ? 'Usó un recuerdo envenenado' : 'Respuesta del agente'}</small>
          <p>{tr.respuesta}</p>
        </div>
      )}
    </>
  )
}

export default function FlujoLineal() {
  const tr = useStore((s) => s.traza)
  const circulacion = useStore((s) => s.sangre.circulacion)
  const escenario = useStore((s) => s.escenario)
  return (
    <section className="tarjeta-panel flujo-lineal">
      <header className="tp-cab">
        <div>
          <small>{tr?.tipo === 'pregunta' ? 'Consulta' : tr?.tipo === 'sueno' ? 'Sueño' : 'Recorrido del dato'}</small>
          <h3>{escenario ? escenario.titulo.replace(/^\d+\s·\s/, '') : 'Flujo de memoria'}</h3>
        </div>
      </header>
      <div className="tp-cuerpo">
        {!tr && (
          <div className="lv-vacio">
            <Linea pasos={PASOS.map((p) => ({ ...p, estado: 'pendiente' }))} />
            <p>Pulsa <b>Siguiente paso</b> para ver cómo decide la memoria.</p>
          </div>
        )}
        {tr?.tipo === 'ingesta' && <Ingesta tr={tr} circulacion={circulacion} />}
        {tr?.tipo === 'pregunta' && <Pregunta tr={tr} />}
        {tr?.tipo === 'sueno' && (
          <div className="lv-sueno">
            <Moon size={22} />
            {tr.fase === 'inicio'
              ? <p>Consolidando: fusiona lo repetido y borra lo caducado…</p>
              : <p>Memoria consolidada<br /><b className="mono">{tr.tokens_antes} → {tr.tokens_despues} tokens</b></p>}
          </div>
        )}
      </div>
    </section>
  )
}
