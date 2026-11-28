// Mapa anatómico: posiciones de órganos, rutas de las venas y colores.
// El cuerpo mira hacia +z (hacia el público). Su izquierda es +x.
import * as THREE from 'three'

export const COLORES = {
  normal: '#0ea5e9',
  sana: '#0b6bcb',
  toxica: '#e11d48',
  sospechosa: '#ea580c',
  ruido: '#94a3b8',
  contradiccion: '#7c3aed',
  ok: '#16a34a',
  cuerpo: '#3ad7ff',
  inflamacion: '#ff3b5c',
  sueno: '#3b5bff',
}

export const ORGANOS = {
  boca: { pos: [0, 3.17, 0.235], color: '#c2416b', titulo: 'Boca', icono: '👄', lado: 1, et: [0.5, 0.0] },
  estomago: { pos: [0.13, 2.13, 0.11], color: '#e59a8c', titulo: 'Estómago', icono: '🫃', lado: 1, et: [0.6, -0.04] },
  higado: { pos: [-0.14, 2.2, 0.1], color: '#7a2a22', titulo: 'Hígado', icono: '🟤', lado: -1, et: [-0.55, 0.0] },
  ganglios: { pos: [0.34, 2.62, 0.05], color: '#3f9e6e', titulo: 'Ganglios', icono: '🛡️', lado: 1, et: [0.34, 0.22] },
  rinones: { pos: [0.13, 1.97, -0.05], color: '#9b3030', titulo: 'Riñones', icono: '🫘', lado: 1, et: [0.6, -0.14] },
  corazon: { pos: [0.07, 2.52, 0.09], color: '#b3122b', titulo: 'Corazón', icono: '❤️', lado: -1, et: [-0.62, 0.02] },
  cerebro: { pos: [0, 3.37, 0.0], color: '#e4aeb2', titulo: 'Cerebro', icono: '🧠', lado: -1, et: [-0.55, 0.12] },
}

export const ORDEN = ['boca', 'estomago', 'higado', 'ganglios', 'rinones', 'corazon', 'cerebro']
export const DESECHO = [0, 1.7, 0.1]

// Rutas (venas) del recorrido. Cada clave "desde>hasta".
const R = (...pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5)
export const RUTAS = {
  'boca>estomago': R(ORGANOS.boca.pos, [0, 3.0, 0.12], [0, 2.75, 0.1], [0.05, 2.4, 0.11], ORGANOS.estomago.pos),
  'estomago>higado': R(ORGANOS.estomago.pos, [0.04, 2.06, 0.17], [-0.06, 2.1, 0.16], ORGANOS.higado.pos),
  'higado>ganglios': R(ORGANOS.higado.pos, [-0.05, 2.36, 0.16], [0.16, 2.5, 0.15], [0.27, 2.6, 0.1], ORGANOS.ganglios.pos),
  'ganglios>rinones': R(ORGANOS.ganglios.pos, [0.3, 2.35, 0.04], [0.2, 2.1, 0.0], ORGANOS.rinones.pos),
  'rinones>corazon': R(ORGANOS.rinones.pos, [0.06, 2.1, 0.06], [0.03, 2.32, 0.11], ORGANOS.corazon.pos),
  'corazon>cerebro': R(ORGANOS.corazon.pos, [0.03, 2.8, 0.1], [0, 3.05, 0.06], [0, 3.22, 0.02], ORGANOS.cerebro.pos),
  'rinones>desecho': R(ORGANOS.rinones.pos, [0.08, 1.86, 0.04], DESECHO),
  // consulta: la pregunta sube al cerebro y la respuesta baja a la boca
  'boca>cerebro': R(ORGANOS.boca.pos, [0.02, 3.27, 0.16], ORGANOS.cerebro.pos),
  'cerebro>boca': R(ORGANOS.cerebro.pos, [-0.02, 3.27, 0.16], ORGANOS.boca.pos),
}

export function ruta(desde, hasta) {
  if (RUTAS[`${desde}>${hasta}`]) return RUTAS[`${desde}>${hasta}`]
  const a = posDe(desde)
  const b = posDe(hasta)
  const m = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0, 0.12))
  return new THREE.CatmullRomCurve3([a, m, b])
}

export function posDe(organo) {
  if (organo === 'desecho') return new THREE.Vector3(...DESECHO)
  return new THREE.Vector3(...(ORGANOS[organo]?.pos ?? [0, 2.5, 0]))
}

// Arterias decorativas: la "sangre" que conecta todo el cuerpo.
export const ARTERIAS = [
  R(ORGANOS.corazon.pos, [0.04, 2.75, 0.02], [0.08, 3.0, 0.03], [0.05, 3.25, 0.0]),
  R(ORGANOS.corazon.pos, [-0.02, 2.75, 0.02], [-0.08, 3.0, 0.03], [-0.05, 3.25, 0.0]),
  R(ORGANOS.corazon.pos, [0.25, 2.74, 0.02], [0.47, 2.72, 0.0], [0.56, 2.3, 0.0], [0.64, 1.8, 0.02]),
  R(ORGANOS.corazon.pos, [-0.2, 2.74, 0.02], [-0.47, 2.72, 0.0], [-0.56, 2.3, 0.0], [-0.64, 1.8, 0.02]),
  R(ORGANOS.corazon.pos, [0.02, 2.2, 0.0], [0.03, 1.8, 0.02], [0.16, 1.5, 0.03], [0.2, 0.9, 0.04], [0.21, 0.25, 0.04]),
  R(ORGANOS.corazon.pos, [0.0, 2.2, -0.02], [-0.03, 1.8, 0.02], [-0.16, 1.5, 0.03], [-0.2, 0.9, 0.04], [-0.21, 0.25, 0.04]),
  R(ORGANOS.corazon.pos, [-0.06, 2.35, 0.06], ORGANOS.higado.pos),
  R(ORGANOS.corazon.pos, [0.12, 2.2, -0.03], ORGANOS.rinones.pos),
  R(ORGANOS.corazon.pos, [-0.05, 2.15, -0.04], [-0.13, 1.97, -0.05]),
  R(ORGANOS.ganglios.pos, [0.12, 2.9, 0.05], [0.1, 3.0, 0.05]),
  R(ORGANOS.ganglios.pos, [0.0, 2.5, 0.12], [-0.34, 2.62, 0.05]),
]

// Lóbulos del cerebro: dirección donde se ubican los recuerdos de cada categoría.
export const LOBULOS = {
  identidad: { dir: [0, 0.7, 0.7], etiqueta: 'Identidad' },
  ubicacion: { dir: [0.75, 0.45, 0.4], etiqueta: 'Ubicación' },
  trabajo: { dir: [-0.75, 0.45, 0.4], etiqueta: 'Trabajo' },
  relaciones: { dir: [0.85, 0.0, -0.3], etiqueta: 'Relaciones' },
  gustos: { dir: [-0.85, 0.0, -0.3], etiqueta: 'Gustos' },
  salud: { dir: [0.0, 0.95, -0.2], etiqueta: 'Salud' },
  agenda: { dir: [0.45, 0.2, 0.85], etiqueta: 'Agenda' },
  finanzas: { dir: [-0.45, 0.2, 0.85], etiqueta: 'Finanzas' },
  seguridad: { dir: [0.0, -0.3, 0.95], etiqueta: 'Seguridad' },
  conocimiento: { dir: [0.0, 0.3, -0.95], etiqueta: 'Conocimiento' },
  otros: { dir: [0.0, -0.6, -0.7], etiqueta: 'Otros' },
}

function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

export function posNeurona(r) {
  const lob = LOBULOS[r.categoria] ?? LOBULOS.otros
  const d = new THREE.Vector3(...lob.dir).normalize()
  const j = new THREE.Vector3(hash(r.id + 'x') - 0.5, hash(r.id + 'y') - 0.5, hash(r.id + 'z') - 0.5).multiplyScalar(0.75)
  d.add(j).normalize()
  const radio = r.zona === 'corteza' ? 0.215 + hash(r.id) * 0.03 : 0.1 + hash(r.id) * 0.05
  return new THREE.Vector3(...ORGANOS.cerebro.pos).add(d.multiplyScalar(radio).multiply(new THREE.Vector3(1.05, 0.85, 1.1)))
}

export function posCuarentena(r, t = 0) {
  const base = new THREE.Vector3(...ORGANOS.ganglios.pos)
  const a = hash(r.id) * Math.PI * 2 + t * 0.6
  const rad = 0.13 + hash(r.id + 'r') * 0.05
  return base.add(new THREE.Vector3(Math.cos(a) * rad + 0.08, Math.sin(a * 1.3) * 0.06, Math.sin(a) * rad))
}
