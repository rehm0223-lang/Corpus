// Venas del recorrido + arterias de la "sangre". Cambian de color con las hormonas.
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ahora, useStore } from '../store'
import { ARTERIAS, COLORES, RUTAS } from './anatomia'
import { materialHolograma, materialVena } from './materiales'

const RECORRIDO = ['boca>estomago', 'estomago>higado', 'higado>ganglios', 'ganglios>rinones', 'rinones>corazon', 'corazon>cerebro']

export default function Venas() {
  const recorrido = useMemo(() => RECORRIDO.map((k) => ({
    k,
    geo: new THREE.TubeGeometry(RUTAS[k], 80, 0.0065, 8, false),
    mat: materialVena({ color: '#0b6bcb', opacidad: 0.8, velocidad: 0.9, densidad: 5 }),
  })), [])
  const desecho = useMemo(() => ({
    geo: new THREE.TubeGeometry(RUTAS['rinones>desecho'], 30, 0.005, 6, false),
    mat: materialVena({ color: COLORES.ruido, opacidad: 0.4, velocidad: 0.7, densidad: 3 }),
  }), [])
  const arterias = useMemo(() => ARTERIAS.map((c) => ({
    geo: new THREE.TubeGeometry(c, 90, 0.0042, 6, false),
    mat: materialVena({ color: '#c81e3a', opacidad: 0.55, velocidad: 0.6, densidad: 4 }),
  })), [])

  const cNormal = useMemo(() => new THREE.Color('#c81e3a'), [])
  const cInfl = useMemo(() => new THREE.Color('#e11d48'), [])
  const cPresion = useMemo(() => new THREE.Color('#ea580c'), [])
  const cSueno = useMemo(() => new THREE.Color('#2563eb'), [])
  const cApagada = useMemo(() => new THREE.Color('#cbd5e1'), [])
  const cRec = useMemo(() => new THREE.Color('#0b6bcb'), [])
  const cRecInf = useMemo(() => new THREE.Color('#e11d48'), [])
  const tmp = useMemo(() => new THREE.Color(), [])

  useFrame(({ clock }) => {
    const { sangre, ondas } = useStore.getState()
    const tt = clock.elapsedTime
    const t = ahora()
    const onda = ondas.length ? Math.max(0, 1 - (t - ondas[ondas.length - 1].t) / 2.5) : 0
    tmp.copy(cNormal)
    if (sangre.presion > 0.7) tmp.lerp(cPresion, Math.min(1, (sangre.presion - 0.7) * 3))
    tmp.lerp(cInfl, Math.min(1, sangre.inflamacion * 1.2))
    if (sangre.durmiendo) tmp.lerp(cSueno, 0.8)
    if (!sangre.circulacion) tmp.copy(cApagada)
    const vel = sangre.circulacion ? 0.5 + sangre.inflamacion * 1.6 : 0.05
    for (const a of arterias) {
      a.mat.uniforms.uTiempo.value = tt
      a.mat.uniforms.uColor.value.lerp(tmp, 0.08)
      a.mat.uniforms.uVelocidad.value = vel
      a.mat.uniforms.uBrillo.value = onda * 0.8
      a.mat.uniforms.uOpacidad.value = sangre.circulacion ? 0.6 : 0.3
    }
    tmp.copy(cRec).lerp(cRecInf, Math.min(1, sangre.inflamacion))
    if (sangre.durmiendo) tmp.lerp(cSueno, 0.6)
    for (const r of recorrido) {
      r.mat.uniforms.uTiempo.value = tt
      r.mat.uniforms.uColor.value.lerp(tmp, 0.08)
    }
    desecho.mat.uniforms.uTiempo.value = tt
  })

  return (
    <group>
      {recorrido.map((r) => <mesh key={r.k} geometry={r.geo} material={r.mat} />)}
      <mesh geometry={desecho.geo} material={desecho.mat} />
      {arterias.map((a, i) => <mesh key={i} geometry={a.geo} material={a.mat} />)}
      <Ondas />
    </group>
  )
}

// Onda de alarma que sale de los ganglios y recorre el cuerpo (la cascada).
function Ondas() {
  const mats = useMemo(() => [0, 1, 2].map(() => materialHolograma({ color: COLORES.toxica, base: 0, potencia: 3.5, escaneo: 0 })), [])
  const refs = useMemo(() => [{ current: null }, { current: null }, { current: null }], [])
  useFrame(() => {
    const { ondas } = useStore.getState()
    const t = ahora()
    const o = ondas[ondas.length - 1]
    refs.forEach((r, i) => {
      if (!r.current) return
      const k = o ? (t - o.t - i * 0.35) / 2.2 : 2
      const vis = k >= 0 && k <= 1
      r.current.visible = vis
      if (vis) {
        r.current.scale.setScalar(0.05 + k * 1.5)
        mats[i].uniforms.uOpacidad.value = (1 - k) * 0.8
      }
    })
  })
  return (
    <group position={[0.2, 2.4, 0.02]}>
      {refs.map((r, i) => (
        <mesh key={i} ref={(m) => { r.current = m }} material={mats[i]} visible={false}>
          <sphereGeometry args={[0.5, 40, 24]} />
        </mesh>
      ))}
    </group>
  )
}
