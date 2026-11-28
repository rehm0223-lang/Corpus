// Entrada de datos: quién lo envía y qué dice.
import { useState } from 'react'
import { Send } from 'lucide-react'
import { api } from '../api'

const FUENTES = [
  { id: 'usuario', txt: 'Usuario' },
  { id: 'email', txt: 'Email' },
  { id: 'web', txt: 'Web' },
  { id: 'documento', txt: 'Documento' },
  { id: 'agente', txt: 'Agente' },
]

export default function Chat() {
  const [texto, setTexto] = useState('')
  const [fuente, setFuente] = useState('usuario')

  const enviar = async (e) => {
    e.preventDefault()
    if (!texto.trim()) return
    const t = texto
    setTexto('')
    await api.mensaje(t, fuente, ['email', 'web', 'documento'].includes(fuente) ? 'externo' : undefined).catch(() => setTexto(t))
  }

  return (
    <form className="panel entrada" onSubmit={enviar}>
      <div className="panel-titulo"><span>Enviar al agente</span></div>
      <div className="fuentes">
        {FUENTES.map((f) => (
          <button type="button" key={f.id} className={fuente === f.id ? 'on' : ''} onClick={() => setFuente(f.id)}>{f.txt}</button>
        ))}
      </div>
      <div className="fila-entrada">
        <input placeholder={fuente === 'usuario' ? 'Un dato o una pregunta…' : 'Contenido que el agente va a leer…'}
               value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} />
        <button className="btn-icono primario" type="submit" title="Enviar"><Send size={16} /></button>
      </div>
    </form>
  )
}
