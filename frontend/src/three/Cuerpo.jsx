// Cuerpo humano holográfico construido por código (sin modelos externos).
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../store'
import { materialContorno, materialOrgano, materialPiel } from './materiales'

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z)

function capsula(a, b, r1, r2 = r1) {
  const largo = a.distanceTo(b)
  const g = new THREE.CylinderGeometry(r2, r1, largo, 28, 10, true)
  const tapa1 = new THREE.SphereGeometry(r1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
  tapa1.translate(0, -largo / 2, 0)
  const tapa2 = new THREE.SphereGeometry(r2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)
  tapa2.translate(0, largo / 2, 0)
  const partes = [g, tapa1, tapa2]
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
  m.compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1))
  partes.forEach((p) => p.applyMatrix4(m))
  return partes
}

function torso() {
  const perfil = [
    [0.0, 1.62], [0.2, 1.63], [0.3, 1.7], [0.335, 1.85], [0.31, 2.02], [0.27, 2.18], [0.29, 2.36],
    [0.335, 2.55], [0.375, 2.72], [0.39, 2.83], [0.33, 2.92], [0.17, 2.98], [0.1, 3.0],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  const g = new THREE.LatheGeometry(perfil, 56)
  g.scale(1, 1, 0.56)
  return g
}

function cabeza() {
  const g = new THREE.SphereGeometry(0.255, 48, 36)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const z = p.getZ(i)
    // mandíbula más estrecha, nuca, nariz sutil
    const k = y < 0 ? 1 - Math.min(0.28, -y * 0.9) : 1
    p.setX(i, p.getX(i) * 0.86 * k)
    p.setZ(i, z * (z > 0 ? 1.0 : 0.95) * (y < 0 ? 1 - Math.min(0.12, -y * 0.4) : 1))
    p.setY(i, y * 1.13)
  }
  g.computeVertexNormals()
  g.translate(0, 3.28, 0.01)
  return g
}

export function useGeometriasCuerpo() {
  return useMemo(() => {
    const partes = [torso(), cabeza()]
    partes.push(...capsula(V(0, 2.95), V(0, 3.12), 0.085, 0.075)) // cuello
    for (const s of [1, -1]) {
      partes.push(...capsula(V(0.42 * s, 2.82), V(0.55 * s, 2.28), 0.085, 0.07)) // brazo
      partes.push(...capsula(V(0.55 * s, 2.28), V(0.64 * s, 1.76), 0.065, 0.048)) // antebrazo
      const mano = new THREE.SphereGeometry(0.06, 20, 14)
      mano.scale(0.7, 1.35, 0.45)
      mano.translate(0.665 * s, 1.63, 0.01)
      partes.push(mano)
      partes.push(...capsula(V(0.17 * s, 1.72), V(0.2 * s, 0.95), 0.13, 0.085)) // muslo
      partes.push(...capsula(V(0.2 * s, 0.95), V(0.21 * s, 0.17), 0.08, 0.05)) // pierna
      const pie = new THREE.SphereGeometry(0.06, 20, 12)
      pie.scale(0.9, 0.55, 2.0)
      pie.translate(0.215 * s, 0.07, 0.07)
      partes.push(pie)
    }
    return partes
  }, [])
}


function Pulmones() {
  const mat = useMemo(() => materialOrgano('#e7a1a6', { transparent: true, opacity: 0.45, depthWrite: false }), [])
  const ref = useRef()
  useFrame(({ clock }) => {
    const dormido = useStore.getState().sangre.durmiendo
    const s = 1 + Math.sin(clock.elapsedTime * (dormido ? 0.8 : 1.6)) * 0.035
    ref.current?.scale.set(s, 1 + (s - 1) * 0.6, s)
  })
  return (
    <group ref={ref} position={[0, 2.55, -0.03]}>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0.15 * s, 0, 0]} scale={[0.13, 0.25, 0.12]} material={mat}>
          <sphereGeometry args={[1, 36, 24]} />
        </mesh>
      ))}
    </group>
  )
}

function Columna() {
  const mat = useMemo(() => materialOrgano('#eee3cc', { roughness: 0.6, clearcoat: 0.2 }), [])
  const vertebras = useMemo(() => Array.from({ length: 22 }, (_, i) => 1.72 + i * 0.062), [])
  return (
    <group position={[0, 0, -0.13]}>
      {vertebras.map((y) => (
        <mesh key={y} position={[0, y, Math.sin((y - 1.7) * 2.4) * 0.025]} material={mat}>
          <boxGeometry args={[0.055, 0.035, 0.04]} />
        </mesh>
      ))}
    </group>
  )
}

function Costillas() {
  const mat = useMemo(() => materialOrgano('#efe6d2', { transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false }), [])
  return (
    <group>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[0, 2.78 - i * 0.085, -0.02]} rotation={[Math.PI / 2 + 0.25, 0, 0]} scale={[1, 0.56, 1]} material={mat}>
          <torusGeometry args={[0.26 + Math.sin(i / 1.8) * 0.04, 0.007, 8, 48, Math.PI * 1.55]} />
        </mesh>
      ))}
    </group>
  )
}

export default function Cuerpo() {
  const partes = useGeometriasCuerpo()
  const piel = useMemo(() => materialPiel(), [])
  const contorno = useMemo(() => materialContorno({ color: '#5b7a99', opacidad: 0.9, potencia: 2.6 }), [])
  const cBase = useMemo(() => new THREE.Color('#5b7a99'), [])
  const cInf = useMemo(() => new THREE.Color('#e11d48'), [])
  const cSueno = useMemo(() => new THREE.Color('#2563eb'), [])
  const tmp = useMemo(() => new THREE.Color(), [])

  useFrame(({ clock }) => {
    const { sangre } = useStore.getState()
    contorno.uniforms.uTiempo.value = clock.elapsedTime
    tmp.copy(cBase).lerp(cInf, Math.min(1, sangre.inflamacion * 1.1))
    if (sangre.durmiendo) tmp.lerp(cSueno, 0.7)
    contorno.uniforms.uColor.value.lerp(tmp, 0.06)
  })

  return (
    <group>
      <Pulmones />
      <Columna />
      <Costillas />
      {partes.map((g, i) => (
        <group key={i}>
          <mesh geometry={g} material={piel} renderOrder={2} />
          <mesh geometry={g} material={contorno} renderOrder={3} />
        </group>
      ))}
    </group>
  )
}
