// Materiales para fondo claro: piel de vidrio con contorno, órganos "húmedos" y venas con flujo.
import * as THREE from 'three'

// Contorno tipo rayos X: opaco en los bordes, transparente en el centro (mezcla normal).
export function materialContorno({ color = '#5b7a99', opacidad = 1, potencia = 2.4, base = 0.0 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTiempo: { value: 0 },
      uOpacidad: { value: opacidad },
      uPotencia: { value: potencia },
      uBase: { value: base },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal; varying vec3 vVista; varying vec3 vMundo;
      void main() {
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        vMundo = mundo.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vVista = normalize(cameraPosition - mundo.xyz);
        gl_Position = projectionMatrix * viewMatrix * mundo;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTiempo, uOpacidad, uPotencia, uBase;
      varying vec3 vNormal; varying vec3 vVista; varying vec3 vMundo;
      void main() {
        float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vVista))), uPotencia);
        float banda = smoothstep(0.07, 0.0, abs(vMundo.y - mod(uTiempo * 0.5, 4.6) + 0.5)) * 0.18;
        gl_FragColor = vec4(uColor, (fres * 0.85 + uBase + banda) * uOpacidad);
      }`,
  })
}

// Piel translúcida (vidrio esmerilado con tono de piel).
export function materialPiel() {
  return new THREE.MeshPhysicalMaterial({
    color: '#f3dccf', roughness: 0.35, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.3,
    transparent: true, opacity: 0.16, depthWrite: false, side: THREE.FrontSide,
  })
}

// Órgano con aspecto orgánico (húmedo, con brillo especular).
export function materialOrgano(color, extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.42, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.25,
    sheen: 0.4, sheenColor: new THREE.Color('#ffd6d6'), emissive: new THREE.Color('#000000'),
    ...extra,
  })
}

export function materialVena({ color = '#0891b2', opacidad = 0.7, velocidad = 1, densidad = 6 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTiempo: { value: 0 },
      uOpacidad: { value: opacidad },
      uVelocidad: { value: velocidad },
      uDensidad: { value: densidad },
      uBrillo: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTiempo, uOpacidad, uVelocidad, uDensidad, uBrillo;
      varying vec2 vUv;
      void main() {
        float pulso = pow(fract(vUv.x * uDensidad - uTiempo * uVelocidad), 5.0);
        vec3 c = mix(uColor, vec3(1.0), pulso * 0.55);
        gl_FragColor = vec4(c, (0.45 + pulso * 0.55 + uBrillo) * uOpacidad);
      }`,
  })
}

// Compatibilidad: algunos efectos (ondas) siguen usando el contorno.
export const materialHolograma = ({ color, opacidad = 1, potencia = 2.2, base = 0 } = {}) =>
  materialContorno({ color, opacidad, potencia, base })
