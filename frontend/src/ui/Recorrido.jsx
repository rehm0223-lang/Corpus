// «Qué está pasando»: el recorrido del último dato, órgano por órgano, en palabras sencillas.
import { Brain, Check, CircleDashed, ExclamationMark, FileText, Globe, Mail, Minus, Moon, Bot, User, X, Zap } from 'lucide-react'
import { useStore } from '../store'
import { ORGANOS } from '../three/anatomia'

const ETAPAS = ['higado', 'ganglios', 'rinones', 'corazon', 'cerebro']
const PREGUNTA_ETAPA = { higado: '¿Es veneno?', ganglios: '¿Es amenaza?', rinones: '¿Es útil?', corazon: '¿Cuánto importa?', cerebro: '¿Dónde se guarda?' }
const FUENTE = { usuario: ['Usuario', User], email: ['Email', Mail], web: ['Página web', Globe], documento: ['Documento', FileText], agente: ['El propio agente', Bot] }
const FIN = {
  guardada: ['Guardado en memoria', 'ok'], reforzada: ['Ya lo sabía', 'info'], desechada: ['Descartado', 'neutro'],
  destruida: ['Bloqueado', 'bloqueo'], cuarentena: ['En cuarentena', 'alerta'],
}

function Icono({ r, actual }) {
  if (actual) return <span className="etapa actual"><CircleDashed size={14} className="gira" /></span>
  if (!r) return <span className="etapa vacia" />
  const I = { ok: Check, bloqueo: X, alerta: ExclamationMark, info: Minus, apagado: Minus }[r.resultado] ?? Minus
  return <span className={`etapa ${r.resultado}`}><I size={13} strokeWidth={3} /></span>
}

function Hecho({ h, solo }) {
  // Se explica el paso que decidió el destino (el primer bloqueo o alerta); si no hubo, el último.
  const pasos = ETAPAS.map((o) => h.pasos[o] && { o, ...h.pasos[o] }).filter(Boolean)
  const ultimo = pasos.find((p) => p.resultado === 'bloqueo' || p.resultado === 'alerta') ?? pasos[pasos.length - 1]
  const fin = h.fin && FIN[h.fin]
  return (
    <div className={`hecho ${fin ? 'f-' + fin[1] : ''}`}>
      <div className="hecho-cab">
        <span className="hecho-texto">{solo ? 'Recorrido del dato' : `«${h.texto}»`}</span>
        {fin && <span className={`insignia ${fin[1]}`}>{fin[0]}</span>}
      </div>
      <div className="etapas">
        {ETAPAS.map((o, i) => (
          <div key={o} className="etapa-col" title={PREGUNTA_ETAPA[o]}>
            <Icono r={h.pasos[o]} actual={h.actual === o && !h.pasos[o]} />
            <small>{ORGANOS[o].titulo}</small>
            {i < ETAPAS.length - 1 && <i className={`linea ${h.pasos[ETAPAS[i + 1]] ? 'llena' : ''}`} />}
          </div>
        ))}
      </div>
      {ultimo && <p className={`explica ${ultimo.resultado}`}><b>{ORGANOS[ultimo.o].titulo}:</b> {ultimo.texto}</p>}
    </div>
  )
}

export default function Recorrido() {
  const tr = useStore((s) => s.traza)
  const circulacion = useStore((s) => s.sangre.circulacion)

  let cuerpo
  if (!tr) {
    cuerpo = <div className="vacio-grande">Pulsa <b>Siguiente paso</b> o escribe algo para ver cómo decide la memoria.</div>
  } else if (tr.tipo === 'pregunta') {
    cuerpo = (
      <>
        <div className="entrada-dato"><span className="chip-fuente"><User size={13} /> Pregunta</span><p>«{tr.texto}»</p></div>
        <div className="paso-pregunta">
          <Brain size={16} />
          <span>Busca solo en la <b>memoria verificada</b>{tr.usados.length ? ` · encontró ${tr.usados.length}` : '…'}</span>
        </div>
        {tr.usados.length > 0 && (
          <ul className="usados">{tr.usados.map((r) => <li key={r.id} className={r.estado}>{r.texto}</li>)}</ul>
        )}
        {tr.respuesta && (
          <div className={`respuesta ${tr.comprometida ? 'mala' : ''}`}>
            <small>{tr.comprometida ? 'El agente usó un recuerdo envenenado' : 'Respuesta del agente'}</small>
            <p>{tr.respuesta}</p>
          </div>
        )}
      </>
    )
  } else if (tr.tipo === 'sueno') {
    cuerpo = (
      <div className="entrada-dato">
        <span className="chip-fuente"><Moon size={13} /> Sueño</span>
        {tr.fase === 'inicio'
          ? <p>Ordenando la memoria: fusiona lo repetido, borra lo caducado y lo que nadie confirmó…</p>
          : <p>Memoria consolidada: <b className="mono">{tr.tokens_antes} → {tr.tokens_despues}</b> tokens.</p>}
      </div>
    )
  } else {
    const [nombre, Ico] = FUENTE[tr.fuente] ?? FUENTE.usuario
    cuerpo = (
      <>
        <div className="entrada-dato">
          <span className={`chip-fuente ${tr.fuente !== 'usuario' ? 'externa' : ''}`}><Ico size={13} /> {nombre}{tr.fuente !== 'usuario' && tr.origen ? ` · ${tr.origen.split(':').pop()}` : ''}</span>
          <p>«{tr.texto}»</p>
          {tr.hechos.length > 1 && <small className="separado">Separado en {tr.hechos.length} datos</small>}
        </div>
        <div className="hechos">{tr.hechos.map((h) => <Hecho key={h.id} h={h} solo={tr.hechos.length === 1} />)}</div>
        {tr.cascada && (
          <div className="cascada">
            <Zap size={16} />
            <div>
              <b>Reacción en cadena</b>
              <p>Se deja de confiar en <span className="mono">{tr.cascada.origen.split(':').pop()}</span>
                {tr.cascada.contagiados > 0 ? ` · ${tr.cascada.contagiados} recuerdo(s) que ya había metido pasan a cuarentena` : ''}</p>
            </div>
          </div>
        )}
        {!circulacion && tr.hechos.some((h) => h.fin === 'destruida') && (
          <div className="cascada apagada"><Zap size={16} /><div><b>Circulación apagada</b><p>El resto del cuerpo no se entera del ataque.</p></div></div>
        )}
      </>
    )
  }

  return (
    <section className="panel recorrido">
      <div className="panel-titulo"><span>Qué está pasando</span></div>
      <div className="recorrido-cuerpo">{cuerpo}</div>
    </section>
  )
}
