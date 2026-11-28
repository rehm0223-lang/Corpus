// Modelo 3D del laboratorio (exportado desde Blender: modelo/construir_laboratorio.py).
import { Component, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'

function Modelo() {
  const { scene } = useGLTF('/inicio/laboratorio.glb')
  return <primitive object={scene} />
}

// Si el modelo no carga, se muestra la imagen de respaldo.
class Respaldo extends Component {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() { return this.state.error ? this.props.imagen : this.props.children }
}

export default function Laboratorio3D() {
  const imagen = <img src="/inicio/laboratorio.webp" alt="Laboratorio de ORGANISMO" draggable={false} />
  return (
    <Respaldo imagen={imagen}>
      <div className="lab3d">
        <Canvas camera={{ position: [8.2, 6.8, 8.2], fov: 34 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <hemisphereLight args={['#ffffff', '#b9c6d8', 0.9]} />
          <directionalLight position={[6, 10, 4]} intensity={1.8} />
          <pointLight position={[0.3, 2.2, 0.9]} color="#5aa7ff" intensity={14} distance={6} />
          <pointLight position={[0.4, 2, -3.1]} color="#9cc9ff" intensity={10} distance={5} />
          <pointLight position={[-3, 2.5, 0.6]} color="#5aa7ff" intensity={8} distance={5} />
          <Suspense fallback={null}>
            <Environment resolution={256}>
              <Lightformer intensity={2} position={[0, 6, 6]} scale={[10, 4, 1]} />
              <Lightformer intensity={1} position={[-6, 3, 0]} rotation-y={Math.PI / 2} scale={[6, 6, 1]} color="#dbeafe" />
            </Environment>
            <Modelo />
            <ContactShadows position={[0, -0.26, 0]} opacity={0.35} scale={14} blur={2.4} far={3} />
          </Suspense>
          <OrbitControls autoRotate autoRotateSpeed={0.5} enablePan={false} minDistance={7} maxDistance={20}
                         minPolarAngle={0.6} maxPolarAngle={1.25} target={[0, 1.2, 0]} />
          <EffectComposer multisampling={4}>
            <Bloom intensity={0.6} luminanceThreshold={0.85} mipmapBlur />
          </EffectComposer>
        </Canvas>
      </div>
    </Respaldo>
  )
}

useGLTF.preload('/inicio/laboratorio.glb')
