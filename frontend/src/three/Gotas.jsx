// Las gotas: cada dato viajando por las venas, de órgano en órgano.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Trail } from '@react-three/drei'
import * as THREE from 'three'
import { ahora, useStore } from '../store'
import { COLORES, posCuarentena, posDe, posNeurona, ruta, RUTAS } from './anatomia'

const DUR = 0.75
const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)

const COLOR_ESTADO = {
  normal: COLORES.normal, sana: COLORES.sana, toxica: COLORES.toxica,
  sospechosa: COLORES.sospechosa, ruido: COLORES.ruido,
}
const COLOR_FIN = {
  guardada: COLORES.sana, desechada: COLORES.ruido, destruida: COLORES.toxica,
  cuarentena: COLORES.sospechosa, reforzada: COLORES.ok,
}

function Gota({ id }) {
  const g = useStore((s) => s.gotas[id])
  const nucleo = useRef()
  const halo = useRef()
  const etiqueta = useRef()
  const chispas = useRef()
  const color = useMemo(() => new THREE.Color(COLORES.normal), [])
  const objetivo = useMemo(() => new THREE.Color(), [])
  const pos = useMemo(() => new THREE.Vector3(), [])
  const offset = useMemo(() => {
    if (!g?.total || g.total < 2) return new THREE.Vector3()
    const k = g.offset - (g.total - 1) / 2
    return new THREE.Vector3(k * 0.035, k * 0.012, 0.02)
  }, [g?.offset, g?.total])
  const dirs = useMemo(() => Array.from({ length: 14 }, () => new THREE.Vector3().randomDirection()), [])

  useFrame(() => {
    if (!g || !nucleo.current) return
    const t = ahora()
    let escala = 1
    let opac = 1
    let explosion = 0
    objetivo.set(g.fin ? COLOR_FIN[g.fin] : COLOR_ESTADO[g.estado] ?? COLORES.normal)

    if (g.fin) {
      const k = Math.min(1, (t - g.tFin) / 1.1)
      const base = posDe(g.organo)
      if (g.fin === 'guardada') {
        const r = useStore.getState().recuerdos[g.recuerdo]
        const destino = r ? posNeurona(r) : base
        pos.copy(base).lerp(destino, suave(k))
        escala = 1 - k * 0.6
      } else if (g.fin === 'desechada') {
        if (k < 0.6) RUTAS['rinones>desecho'].getPointAt(suave(k / 0.6), pos)
        else pos.copy(posDe('desecho')).add(new THREE.Vector3(0, -(k - 0.6) * 0.9, 0.05))
        opac = 1 - Math.max(0, (k - 0.5) * 2)
      } else if (g.fin === 'destruida') {
        pos.copy(base)
        explosion = k
        escala = 1 + k * 2.5
        opac = 1 - k
      } else if (g.fin === 'cuarentena') {
        const r = useStore.getState().recuerdos[g.recuerdo]
        pos.copy(base).lerp(r ? posCuarentena(r, t) : base, suave(k))
        opac = 1 - k * 0.7
      } else {
        pos.copy(base)
        escala = 1 + Math.sin(k * Math.PI) * 1.2
        opac = 1 - k
      }
    } else if (g.desde && g.desde !== g.organo) {
      const k = Math.min(1, (t - g.t0) / DUR)
      ruta(g.desde, g.organo).getPointAt(suave(k), pos)
      pos.add(offset)
    } else {
      pos.copy(posDe(g.organo)).add(offset)
      escala = 1 + Math.sin(t * 8) * 0.12
    }

    color.lerp(objetivo, 0.18)
    nucleo.current.position.copy(pos)
    nucleo.current.scale.setScalar(escala)
    nucleo.current.material.color.copy(color)
    nucleo.current.material.opacity = opac
    halo.current.position.copy(pos)
    halo.current.scale.setScalar(escala * (1.6 + Math.sin(t * 6) * 0.2))
    halo.current.material.color.copy(color)
    halo.current.material.opacity = 0.18 * opac
    if (etiqueta.current) {
      etiqueta.current.position.copy(pos).add(new THREE.Vector3(0.06, 0.05, 0))
    }
    if (chispas.current) {
      chispas.current.visible = explosion > 0
      chispas.current.position.copy(pos)
      chispas.current.children.forEach((c, i) => {
        c.position.copy(dirs[i]).multiplyScalar(explosion * 0.35)
        c.material.opacity = 1 - explosion
      })
    }
  })

  if (!g) return null
  const corto = g.texto.length > 44 ? g.texto.slice(0, 42) + '…' : g.texto
  return (
    <group>
      <Trail width={0.22} length={4} color={COLOR_FIN[g.fin] ?? COLOR_ESTADO[g.estado] ?? '#0ea5e9'} attenuation={(w) => w * w}>
        <mesh ref={nucleo}>
          <sphereGeometry args={[0.017, 18, 14]} />
          <meshBasicMaterial transparent toneMapped={false} />
        </mesh>
      </Trail>
      <mesh ref={halo}>
        <sphereGeometry args={[0.03, 16, 12]} />
        <meshBasicMaterial transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={chispas} visible={false}>
        {dirs.map((_, i) => (
          <mesh key={i}><sphereGeometry args={[0.008, 6, 6]} /><meshBasicMaterial color={COLORES.toxica} transparent toneMapped={false} /></mesh>
        ))}
      </group>
      {!g.fin && (
        <group ref={etiqueta}>
          <Html center={false} zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
            <div className={`gota-etiqueta e-${g.estado}`}>{corto}</div>
          </Html>
        </group>
      )}
    </group>
  )
}

export default function Gotas() {
  const ids = useStore((s) => Object.keys(s.gotas).join('|'))
  return <group>{ids ? ids.split('|').map((id) => <Gota key={id} id={id} />) : null}</group>
}
