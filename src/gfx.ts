import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const { sin, cos, PI } = Math
export const clamp = (v: number, l = 0, h = 1) => Math.max(l, Math.min(h, v))
export const smooth = (x: number) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
export const blend = (a: number, b: number, k: number) => a + (b - a) * k
export const ink = 0x172139,
  jade = 0x139f9e,
  coral = 0xef4331,
  butter = 0xffb62a,
  milk = 0xffedc3,
  sea = 0x084754
export const basic = (color: number | string) => new T.MeshBasicMaterial({ color })
export const paint = (color: number | string, roughness = 0.46, metalness = 0.06) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
type M = T.Material | number
const solids = new Map<number, T.Material>()
function mat(m: M) {
  if (typeof m !== 'number') return m
  if (!solids.has(m)) solids.set(m, paint(m))
  return solids.get(m)!
}
export function put<G extends T.Object3D>(p: T.Object3D, o: G, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
export const group = (p: T.Object3D, x = 0, y = 0, z = 0) => put(p, new T.Group(), x, y, z)
export function mesh(p: T.Object3D, geo: T.BufferGeometry, m: M, x = 0, y = 0, z = 0, shadow = true) {
  const obj = put(p, new T.Mesh(geo, mat(m)), x, y, z)
  obj.castShadow = obj.receiveShadow = shadow
  return obj
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 24, 16),
  flat = new T.PlaneGeometry()
export function box(
  p: T.Object3D,
  m: M,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0
) {
  const obj = mesh(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : cube, m, x, y, z)
  if (!r) obj.scale.set(w, h, d)
  return obj
}
export function oval(p: T.Object3D, m: M, x: number, y: number, z: number, w: number, h: number, d: number) {
  const o = mesh(p, sphere, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function panel(p: T.Object3D, m: M, x: number, y: number, z: number, w: number, h: number, yaw = 0) {
  const obj = mesh(p, flat, m, x, y, z, false)
  obj.scale.set(w, h, 1)
  obj.rotation.y = yaw
  return obj
}
export function tube(p: T.Object3D, m: M, points: T.Vector3[], radius: number, segments = 16) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(points), segments, radius, 8), m)
}
export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const map = new T.CanvasTexture(el)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function radial(stops: [number, string][]) {
  return canvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [x, s] of stops) g.addColorStop(x, s)
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export const haze = radial([
  [0, '#fff'],
  [0.24, '#ffffff83'],
  [0.65, '#ffffff18'],
  [1, '#ffffff00'],
])
export function shadow(p: T.Object3D, w: number, d: number, strength = 0.65) {
  const m = new T.MeshBasicMaterial({
    map: haze,
    color: 0x391b31,
    transparent: true,
    opacity: strength,
    depthWrite: false,
  })
  const o = panel(p, m, 0, 0.009, 0, w, d)
  o.rotation.x = -PI / 2
  o.renderOrder = 2
  return o
}
export function glow(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: number,
  strength = 0.45
) {
  const mat = new T.SpriteMaterial({
    map: haze,
    color,
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: strength,
    depthWrite: false,
  })
  const g = put(p, new T.Sprite(mat), x, y, z)
  g.scale.set(w, h, 1)
  return g
}
export function flatten(staticGroup: T.Group) {
  const batches = new Map<T.Material, { g: T.BufferGeometry[]; cast: boolean; receive: boolean }>()
  staticGroup.updateWorldMatrix(true, true)
  staticGroup.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const m = obj.material as T.Material
    let b = batches.get(m)
    if (!b) {
      b = { g: [], cast: obj.castShadow, receive: obj.receiveShadow }
      batches.set(m, b)
    }
    const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
    geo.applyMatrix4(obj.matrixWorld)
    b.g.push(geo)
  })
  staticGroup.clear()
  for (const [m, b] of batches) {
    const obj = new T.Mesh(mergeGeometries(b.g), m)
    obj.castShadow = b.cast
    obj.receiveShadow = b.receive
    staticGroup.add(obj)
    b.g.forEach((g) => g.dispose())
  }
}
export function asset(file: string) {
  const pack = (window as Window & { spudAssets?: Record<string, string> }).spudAssets
  return pack?.[file] ?? './' + file
}
export async function texture(name: string) {
  const t = await new T.TextureLoader().loadAsync(asset(name + '.webp'))
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
export function inkLine(o: T.Mesh, size = 0.003, color = 0x241929) {
  const material = new T.MeshBasicMaterial({ color, side: T.BackSide })
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed+=normal*' + size.toFixed(5) + ';'
    )
  }
  material.customProgramCacheKey = () => String(size)
  const line =
    o instanceof T.SkinnedMesh ? new T.SkinnedMesh(o.geometry, material) : new T.Mesh(o.geometry, material)
  if (line instanceof T.SkinnedMesh && o instanceof T.SkinnedMesh) {
    line.bind(o.skeleton, o.bindMatrix)
    line.frustumCulled = false
  }
  o.add(line)
  return line
}
export function toon(m: T.MeshStandardMaterial, tag: string) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float l = dot(normal,normalize(vec3(.64,.62,.38)));
    float band = .72+.18*smoothstep(-.25,-.19,l)+.20*smoothstep(.30,.36,l);
    vec3 v=normalize(vViewPosition);
    float edge=pow(1.0-clamp(dot(normal,v),0.,1.),2.3);
    float rim=edge*smoothstep(-.2,.62,dot(normal,normalize(vec3(.82,.62,-.2))));
    outgoingLight = mix(outgoingLight,diffuseColor.rgb*vec3(1.24,1.11,1.09),.46)*band + rim*vec3(1.22,.72,.34);
    outgoingLight += edge*.17*vec3(.24,.48,.69);
    #include <opaque_fragment>`
    )
  }
  m.customProgramCacheKey = () => tag
  return m
}
