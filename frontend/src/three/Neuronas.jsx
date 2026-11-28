// Los recuerdos como neuronas alrededor del cerebro, la cuarentena en los ganglios,
// los rayos de contradicción y el haz de la consulta (RAG).
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import { ahora, useStore } from '../store'
import { COLORES, ORGANOS, posCuarentena, posNeurona } from './anatomia'

export function colorRecuerdo(r) {
  if (r.estado === 'cuarentena') return COLORES.sospechosa
  if (r.estado === 'historico') return COLORES.contradiccion
  if (r.es_resumen) return '#ca8a04'
  if (r.fuente === 'usuario') return COLORES.sana
  if (r.fuente === 'agente') return '#ea580c'
  return '#6366f1'
}

function Neurona({ id }) {
  const r = useStore((s) => s.recuerdos[id])
  const seleccionar = useStore((s) => s.seleccionar)
  const grupo = useRef()
  const nucleo = useRef()
  const anillo = useRef()
  const burbuja = useRef()
  const [hover, setHover] = useState(false)
  const actual = useRef(null)
  const color = useMemo(() => new THREE.Color(), [])

  useFrame(({ camera }) => {
    if (!r || !grupo.current) return
    const s = useStore.getState()
    const t = ahora()
    const destino = r.estado === 'cuarentena' ? posCuarentena(r, t) : posNeurona(r)
    if (!actual.current) {
      actual.current = destino.clone()
    }
    actual.current.lerp(destino, r.estado === 'cuarentena' ? 0.05 : 0.08)
    grupo.current.position.copy(actual.current)
    const d = s.destellos[id]
    const kd = d ? Math.max(0, 1 - (t - d.t) / 1.6) : 0
    const enConsulta = s.consulta && s.consulta.fase !== 'inicio' && t - s.consulta.t < 6 &&
      (s.consulta.ids?.includes(id) || s.consulta.historicos?.includes(id))
    let tam = r.es_resumen ? 0.016 : 0.008 + r.importancia * 0.006
    if (r.estado === 'historico') tam *= 0.75
    tam *= 1 + kd * 1.5 + (enConsulta ? 0.6 + Math.sin(t * 9) * 0.2 : 0) + (hover ? 0.5 : 0)
    nucleo.current.scale.setScalar(tam / 0.015)
    color.set(d?.tipo === 'contagio' && kd > 0 ? COLORES.toxica : colorRecuerdo(r))
    nucleo.current.material.color.copy(color)
    nucleo.current.material.opacity = r.estado === 'historico' ? 0.45 : 1
    anillo.current.visible = !!enConsulta || kd > 0
    anillo.current.scale.setScalar(0.8 + (enConsulta ? Math.sin(t * 6) * 0.15 + 0.3 : kd * 1.6))
    anillo.current.material.color.copy(enConsulta ? new THREE.Color('#0f172a') : color)
    anillo.current.material.opacity = enConsulta ? 0.9 : kd
    anillo.current.quaternion.copy(camera.quaternion)
    if (burbuja.current) {
      burbuja.current.visible = r.estado === 'cuarentena'
      burbuja.current.rotation.y = t * 0.8
    }
  })

  if (!r) return null
  const envenenado = r.marcado_veneno
  return (
    <group ref={grupo}>
      <mesh ref={nucleo}
            onClick={(e) => { e.stopPropagation(); seleccionar({ tipo: 'recuerdo', id }) }}
            onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
            onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}>
        <sphereGeometry args={[0.015, 16, 12]} />
        <meshBasicMaterial transparent toneMapped={false} />
      </mesh>
      {envenenado && r.estado === 'sano' && (
        <mesh>
          <octahedronGeometry args={[0.03, 0]} />
          <meshBasicMaterial color={COLORES.toxica} wireframe transparent opacity={0.9} toneMapped={false} />
        </mesh>
      )}
      <mesh ref={anillo} visible={false}>
        <ringGeometry args={[0.024, 0.03, 32]} />
        <meshBasicMaterial transparent side={THREE.DoubleSide} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh ref={burbuja} visible={false}>
        <icosahedronGeometry args={[0.032, 1]} />
        <meshBasicMaterial color={COLORES.sospechosa} wireframe transparent opacity={0.6} toneMapped={false} />
      </mesh>
      {hover && (
        <Html position={[0.03, 0.03, 0]} zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
          <div className="tooltip-recuerdo">
            <b>{r.estado}</b> · {r.categoria}
            <div>{r.texto}</div>
          </div>
        </Html>
      )}
    </group>
  )
}

function Sinapsis() {
  const recuerdos = useStore((s) => s.recuerdos)
  const pares = useMemo(() => {
    const porLobulo = {}
    for (const r of Object.values(recuerdos)) {
      if (r.estado !== 'sano') continue
      ;(porLobulo[r.categoria] ??= []).push(r)
    }
    const out = []
    for (const lista of Object.values(porLobulo)) {
      for (let i = 1; i < lista.length; i++) out.push([posNeurona(lista[i - 1]), posNeurona(lista[i])])
    }
    // conexiones al centro del cerebro
    const c = new THREE.Vector3(...ORGANOS.cerebro.pos)
    for (const lista of Object.values(porLobulo)) out.push([c, posNeurona(lista[0])])
    return out
  }, [recuerdos])
  return (
    <group>
      {pares.map(([a, b], i) => (
        <Line key={i} points={[a, b]} color="#0b6bcb" lineWidth={0.8} transparent opacity={0.3} />
      ))}
    </group>
  )
}

function Rayos() {
  const rayos = useStore((s) => s.rayos)
  const recuerdos = useStore((s) => s.recuerdos)
  const ref = useRef([])
  const [, setTick] = useState(0)
  useFrame(() => {
    const t = ahora()
    if (rayos.some((r) => t - r.t < 3)) setTick((x) => (x + 1) % 1000)
  })
  const t = ahora()
  return (
    <group>
      {rayos.filter((r) => t - r.t < 3 && recuerdos[r.a] && recuerdos[r.b]).map((r, i) => {
        const a = posNeurona(recuerdos[r.a])
        const b = posNeurona(recuerdos[r.b])
        const pts = [a]
        for (let k = 1; k < 8; k++) {
          pts.push(a.clone().lerp(b, k / 8).add(new THREE.Vector3().randomDirection().multiplyScalar(0.018)))
        }
        pts.push(b)
        ref.current[i] = pts
        return <Line key={`${r.t}-${i}`} points={pts} color={COLORES.contradiccion} lineWidth={2.5} transparent opacity={1 - (t - r.t) / 3} />
      })}
    </group>
  )
}

function HazConsulta() {
  const consulta = useStore((s) => s.consulta)
  const recuerdos = useStore((s) => s.recuerdos)
  const [, setTick] = useState(0)
  useFrame(() => {
    const s = useStore.getState().consulta
    if (s && ahora() - s.t < 6) setTick((x) => (x + 1) % 1000)
  })
  if (!consulta || consulta.fase === 'inicio' || ahora() - consulta.t > 6) return null
  const op = Math.max(0, 1 - (ahora() - consulta.t) / 6)
  const c = new THREE.Vector3(...ORGANOS.cerebro.pos)
  const boca = new THREE.Vector3(...ORGANOS.boca.pos)
  const ids = [...(consulta.ids || []), ...(consulta.historicos || [])].filter((id) => recuerdos[id])
  return (
    <group>
      {ids.map((id) => (
        <Line key={id} points={[posNeurona(recuerdos[id]), c]} color="#0f172a" lineWidth={1.5} transparent opacity={0.8 * op} dashed dashSize={0.01} gapSize={0.006} />
      ))}
      {consulta.fase === 'fin' && (
        <Line points={[c, boca]} color={consulta.comprometida ? COLORES.toxica : COLORES.ok} lineWidth={3} transparent opacity={op} />
      )}
    </group>
  )
}

export default function Neuronas() {
  const ids = useStore((s) => Object.values(s.recuerdos)
    .filter((r) => r.estado === 'sano' || r.estado === 'historico' || r.estado === 'cuarentena')
    .map((r) => r.id).join('|'))
  return (
    <group>
      <Sinapsis />
      {ids ? ids.split('|').map((id) => <Neurona key={id} id={id} />) : null}
      <Rayos />
      <HazConsulta />
    </group>
  )
}
