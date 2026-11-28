// Los órganos: forma propia, brillo según su estado y etiqueta con línea guía.
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import { ahora, useStore } from '../store'
import { COLORES, ORGANOS } from './anatomia'
import { materialOrgano } from './materiales'

// ---------------------------------------------------------------- geometrías
function geoCerebro() {
  const g = new THREE.SphereGeometry(0.2, 96, 72)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    const pliegues = Math.sin(n.x * 23 + Math.sin(n.y * 9) * 2.2) * Math.sin(n.y * 21 + n.z * 7) * Math.sin(n.z * 19 + n.x * 5)
    const cisura = -0.028 * Math.exp(-((n.x / 0.07) ** 2)) * (n.y > -0.3 ? 1 : 0)
    const r = 0.2 + pliegues * 0.011 + cisura
    v.copy(n).multiplyScalar(r).multiply(new THREE.Vector3(0.92, 0.8, 1.08))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

function geoCorazon() {
  const s = new THREE.Shape()
  s.moveTo(25, 25)
  s.bezierCurveTo(25, 25, 20, 0, 0, 0)
  s.bezierCurveTo(-30, 0, -30, 35, -30, 35)
  s.bezierCurveTo(-30, 55, -10, 77, 25, 95)
  s.bezierCurveTo(60, 77, 80, 55, 80, 35)
  s.bezierCurveTo(80, 35, 80, 0, 50, 0)
  s.bezierCurveTo(35, 0, 25, 25, 25, 25)
  const g = new THREE.ExtrudeGeometry(s, { depth: 24, bevelEnabled: true, bevelSegments: 6, steps: 2, bevelSize: 10, bevelThickness: 12, curveSegments: 24 })
  g.center()
  g.scale(0.0011, 0.0011, 0.0011)
  g.rotateZ(Math.PI + 0.35)
  return g
}

function geoHigado() {
  const g = new THREE.SphereGeometry(1, 48, 32)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    p.setXYZ(i, x * 0.17, y * 0.09 * (1 - x * 0.45) + (x > 0 ? -x * 0.03 : 0), p.getZ(i) * 0.1)
  }
  g.computeVertexNormals()
  g.rotateZ(-0.22)
  return g
}

function geoEstomago() {
  const c = new THREE.CatmullRomCurve3([
    [-0.07, 0.12, 0], [-0.03, 0.09, 0.01], [0.04, 0.07, 0.01], [0.075, 0.0, 0.0], [0.05, -0.065, 0], [-0.03, -0.08, 0], [-0.08, -0.05, 0],
  ].map((a) => new THREE.Vector3(...a)))
  const g = new THREE.TubeGeometry(c, 64, 0.042, 20, false)
  const p = g.attributes.position
  // más ancho en el fondo, como un estómago real
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const k = 1 + Math.max(0, 0.06 - y) * 2.5
    p.setX(i, p.getX(i) * k)
  }
  g.computeVertexNormals()
  return g
}

function geoRinon() {
  const g = new THREE.SphereGeometry(1, 36, 24)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    p.setXYZ(i, p.getX(i) * 0.042 - 0.018 * (1 - y * y), y * 0.075, p.getZ(i) * 0.034)
  }
  g.computeVertexNormals()
  return g
}

const NODOS_LINFA = [
  [0.34, 2.62, 0.05], [-0.34, 2.62, 0.05], [0.09, 2.98, 0.06], [-0.09, 2.98, 0.06],
  [0.18, 1.78, 0.1], [-0.18, 1.78, 0.1], [0.4, 2.45, 0.03], [-0.4, 2.45, 0.03],
]

// ---------------------------------------------------------------- órgano genérico
function Organo({ id, children, escala = 1, centro, fijo = false }) {
  const info = ORGANOS[id]
  const pos = centro ?? info.pos
  const grupo = useRef()
  const mat = useMemo(() => materialOrgano(info.color, { transparent: true }), [info.color])
  const cBase = useMemo(() => new THREE.Color(info.color), [info.color])
  const cAlerta = useMemo(() => new THREE.Color(COLORES.toxica), [])
  const cApagado = useMemo(() => new THREE.Color('#b8c0cc'), [])
  const cPulso = useMemo(() => new THREE.Color('#38bdf8'), [])
  const tmp = useMemo(() => new THREE.Color(), [])
  const [hover, setHover] = useState(false)
  const seleccionar = useStore((s) => s.seleccionar)

  useFrame(({ clock }) => {
    const s = useStore.getState()
    const t = ahora()
    const activo = s.organos[id]?.activo !== false
    const est = s.organoEstado[id]
    const alerta = est && est.estado === 'alerta' && t - est.t < 5
    const pulso = Math.max(0, 1 - (t - (s.pulsos[id] ?? -10)) / 0.9)
    let sc = escala * (1 + pulso * 0.25)
    if (id === 'corazon') {
      const bpm = 64 + s.sangre.inflamacion * 70 + (s.sangre.durmiendo ? -18 : 0)
      const fase = (clock.elapsedTime * bpm) / 60
      const latido = Math.max(0, Math.sin(fase * Math.PI * 2)) ** 8 + 0.5 * Math.max(0, Math.sin((fase - 0.18) * Math.PI * 2)) ** 10
      sc *= 1 + latido * 0.12
    }
    if (!fijo) grupo.current.scale.setScalar(sc * (hover ? 1.12 : 1))
    mat.color.lerp(activo ? cBase : cApagado, 0.15)
    mat.opacity = activo ? 1 : 0.35
    // brillo interno: azul al procesar un dato, rojo en alerta
    if (alerta && activo) {
      tmp.copy(cAlerta)
      mat.emissiveIntensity = 0.35 + Math.sin(clock.elapsedTime * 10) * 0.25
    } else {
      tmp.copy(cPulso)
      mat.emissiveIntensity = pulso * 0.3
    }
    mat.emissive.lerp(tmp, 0.3)
  })

  return (
    <group position={pos}>
      <group ref={grupo}
             onClick={(e) => { e.stopPropagation(); seleccionar({ tipo: 'organo', id }) }}
             onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' }}
             onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}>
        {children(mat)}
      </group>
    </group>
  )
}

function Etiqueta({ id }) {
  const info = ORGANOS[id]
  const o = useStore((s) => s.organos[id])
  const est = useStore((s) => s.organoEstado[id])
  const seleccionar = useStore((s) => s.seleccionar)
  const desde = new THREE.Vector3(...info.pos)
  const hasta = desde.clone().add(new THREE.Vector3(info.et[0], info.et[1], 0.05))
  const apagado = o && o.activo === false
  const alerta = est?.estado === 'alerta'
  return (
    <group>
      <Line points={[desde, hasta]} color={apagado ? '#3a4252' : info.color} lineWidth={1} transparent opacity={0.55} />
      <Html position={hasta} center zIndexRange={[5, 0]} style={{ pointerEvents: 'auto' }}>
        <button className={`etiqueta-organo ${info.lado < 0 ? 'izq' : 'der'} ${apagado ? 'apagado' : ''} ${alerta ? 'alerta' : ''}`}
                style={{ '--c': info.color }} onClick={() => seleccionar({ tipo: 'organo', id })}>
          <i className="punto" />
          <span className="nom">{info.titulo}</span>
        </button>
      </Html>
    </group>
  )
}

export default function Organos() {
  const geo = useMemo(() => ({
    cerebro: geoCerebro(), corazon: geoCorazon(), higado: geoHigado(), estomago: geoEstomago(), rinon: geoRinon(),
  }), [])
  const lineasLinfa = useMemo(() => [
    [NODOS_LINFA[0], NODOS_LINFA[6]], [NODOS_LINFA[1], NODOS_LINFA[7]], [NODOS_LINFA[0], NODOS_LINFA[2]],
    [NODOS_LINFA[1], NODOS_LINFA[3]], [NODOS_LINFA[2], NODOS_LINFA[3]], [NODOS_LINFA[0], NODOS_LINFA[4]], [NODOS_LINFA[1], NODOS_LINFA[5]],
  ], [])

  return (
    <group>
      <Organo id="cerebro">{(m) => <mesh geometry={geo.cerebro} material={m} />}</Organo>
      <Organo id="boca">{(m) => (
        <mesh material={m} scale={[1, 0.42, 1]}><torusGeometry args={[0.042, 0.012, 12, 40]} /></mesh>
      )}</Organo>
      <Organo id="corazon">{(m) => <mesh geometry={geo.corazon} material={m} />}</Organo>
      <Organo id="higado">{(m) => <mesh geometry={geo.higado} material={m} />}</Organo>
      <Organo id="estomago">{(m) => <mesh geometry={geo.estomago} material={m} />}</Organo>
      <Organo id="rinones" centro={[0, 1.97, -0.05]}>{(m) => (
        <>
          <mesh geometry={geo.rinon} material={m} position={[0.13, 0, 0]} />
          <mesh geometry={geo.rinon} material={m} position={[-0.13, 0, 0]} scale={[-1, 1, 1]} />
        </>
      )}</Organo>
      <Organo id="ganglios" centro={[0, 0, 0]} fijo>{(m) => (
        <>
          {NODOS_LINFA.map((p, i) => (
            <mesh key={i} position={p} material={m}><sphereGeometry args={[i === 0 ? 0.034 : 0.02, 18, 14]} /></mesh>
          ))}
          {lineasLinfa.map(([a, b], i) => <Line key={i} points={[a, b]} color="#3f9e6e" lineWidth={1.2} transparent opacity={0.6} />)}
        </>
      )}</Organo>
      {Object.keys(ORGANOS).map((id) => <Etiqueta key={id} id={id} />)}
    </group>
  )
}
