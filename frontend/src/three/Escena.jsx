// Escena 3D: cámara, luces, plataforma holográfica y postprocesado.
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { CameraControls, ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useStore } from '../store'
import Cuerpo from './Cuerpo'
import Organos from './Organos'
import Venas from './Venas'
import Gotas from './Gotas'
import Neuronas from './Neuronas'
import { ORGANOS } from './anatomia'

const PRESETS = {
  cuerpo: { pos: [0, 2.72, 6.2], obj: [0, 2.55, 0] },
  completo: { pos: [0, 2.1, 8.2], obj: [0, 1.85, 0] },
  cerebro: { pos: [0.45, 3.5, 3.0], obj: [0, 3.15, 0] },
}

function Director() {
  const ref = useRef()
  const camara = useStore((s) => s.camara)
  const foco = useStore((s) => s.foco)
  const auto = useStore((s) => s.camaraAuto)
  const seleccion = useStore((s) => s.seleccion)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    let destino = PRESETS[camara] ?? PRESETS.cuerpo
    const organo = seleccion?.tipo === 'organo' ? seleccion.id : auto ? foco : null
    if (organo && ORGANOS[organo]) {
      if (organo === 'cerebro') destino = PRESETS.cerebro
      else {
        const p = ORGANOS[organo].pos
        destino = { pos: [p[0] * 0.4, 2.75, 4.6], obj: [p[0] * 0.4, 2.6, 0] }
      }
    }
    c.setLookAt(...destino.pos, ...destino.obj, true)
  }, [camara, foco, auto, seleccion])

  return (
    <CameraControls ref={ref} makeDefault minDistance={0.6} maxDistance={11} smoothTime={0.6}
                    minPolarAngle={0.35} maxPolarAngle={Math.PI * 0.62} truckSpeed={0.6} />
  )
}

function Plataforma() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTiempo: { value: 0 }, uColor: { value: new THREE.Color('#0b6bcb') } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTiempo; uniform vec3 uColor; varying vec2 vUv;
      void main(){
        vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x);
        float anillos = smoothstep(0.03, 0.0, abs(fract(r * 6.0 - uTiempo * 0.25) - 0.5) - 0.46);
        float borde = smoothstep(0.02, 0.0, abs(r - 0.96)) + smoothstep(0.015, 0.0, abs(r - 0.7)) * 0.6;
        float marcas = step(0.92, fract(a * 9.549 + uTiempo * 0.05)) * smoothstep(0.86, 0.9, r) * step(r, 0.95);
        float brillo = (1.0 - r) * 0.35;
        float alpha = (anillos * 0.25 + borde * 0.8 + marcas * 0.7 + brillo) * step(r, 1.0);
        gl_FragColor = vec4(uColor, alpha * 0.45);
      }`,
  }), [])
  useFrame(({ clock }) => {
    mat.uniforms.uTiempo.value = clock.elapsedTime
    const { sangre } = useStore.getState()
    mat.uniforms.uColor.value.lerp(new THREE.Color(sangre.inflamacion > 0.3 ? '#e11d48' : sangre.durmiendo ? '#2563eb' : '#0b6bcb'), 0.04)
  })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={mat}>
      <circleGeometry args={[1.25, 96]} />
    </mesh>
  )
}

function HazProyector() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color('#3ad7ff') } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uColor; varying vec2 vUv; void main(){ gl_FragColor = vec4(uColor, pow(1.0 - vUv.y, 3.0) * 0.12); }',
  }), [])
  return (
    <mesh position={[0, 1.2, 0]} material={mat}>
      <cylinderGeometry args={[0.9, 1.2, 2.4, 64, 1, true]} />
    </mesh>
  )
}

// Desplaza el encuadre para que el cuerpo quede centrado en el hueco libre
// (entre las columnas laterales y encima del diagrama de flujo).
function Encuadre() {
  const { camera, size } = useThree()
  const vista = useStore((s) => s.vista)
  useEffect(() => {
    if (vista === 'organismo') {
      const dx = (420 - 300) / 2 // columna derecha más ancha que la izquierda
      const dy = 110 // alto del diagrama de flujo
      camera.setViewOffset(size.width, size.height, dx, dy, size.width, size.height)
    } else camera.clearViewOffset()
    camera.updateProjectionMatrix()
  }, [vista, size, camera])
  return null
}

function Organismo() {
  const grupo = useRef()
  useFrame(({ clock }) => {
    const dormido = useStore.getState().sangre.durmiendo
    grupo.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.22
    grupo.current.position.y = Math.sin(clock.elapsedTime * (dormido ? 0.5 : 0.9)) * 0.012
  })
  return (
    <group ref={grupo}>
      <Cuerpo />
      <Venas />
      <Organos />
      <Neuronas />
      <Gotas />
    </group>
  )
}

export default function Escena() {
  const limpiar = useStore((s) => s.seleccionar)
  return (
    <Canvas className="lienzo" dpr={[1, 2]} gl={{ antialias: true, powerPreference: 'high-performance' }}
            camera={{ fov: 32, position: PRESETS.cuerpo.pos, near: 0.05, far: 60 }}
            onPointerMissed={() => limpiar(null)}>
      <color attach="background" args={['#eef2f7']} />
      <fog attach="fog" args={['#eef2f7', 8, 18]} />
      <hemisphereLight args={['#ffffff', '#cbd5e1', 0.9]} />
      <directionalLight position={[3, 6, 5]} intensity={1.6} />
      <directionalLight position={[-4, 3, -3]} intensity={0.6} color="#dbeafe" />
      <Suspense fallback={null}>
        {/* Iluminación de estudio generada por código (sin descargar HDRI) */}
        <Environment resolution={256}>
          <Lightformer intensity={2.2} position={[0, 4, 4]} scale={[6, 3, 1]} />
          <Lightformer intensity={1.2} position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[4, 4, 1]} />
          <Lightformer intensity={1.2} position={[5, 2, 0]} rotation-y={-Math.PI / 2} scale={[4, 4, 1]} color="#e0f2fe" />
        </Environment>
        <Organismo />
        <Plataforma />
        <ContactShadows position={[0, 0.01, 0]} opacity={0.35} scale={3} blur={2.4} far={2} />
        <Director />
        <Encuadre />
        <EffectComposer multisampling={4}>
          <Bloom intensity={0.35} luminanceThreshold={0.92} luminanceSmoothing={0.2} mipmapBlur />
          <Vignette eskil={false} offset={0.3} darkness={0.25} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  )
}
