import * as T from 'three'
import {
  PI,
  cos,
  sin,
  V,
  oval,
  mesh,
  group,
  inkLine,
  paint,
  toon,
  canvas,
  coral,
  milk,
  butter,
  basic,
  tube,
} from './gfx'
import { RAD, profile, type Kind } from './lane'

const pinGeo = new T.LatheGeometry(
  profile.map(([r, y]) => new T.Vector2(r, y)),
  32
)
const pinMat = paint(0xfff9e8, 0.26, 0.07)
pinMat.map = canvas(16, 512, (c) => {
  c.fillStyle = '#fffdf6'
  c.fillRect(0, 0, 16, 512)
  c.fillStyle = '#f92b1d'
  for (const i of [10.2, 11.56]) c.fillRect(0, 512 * (1 - i / (profile.length - 1)), 16, 22)
  c.fillStyle = '#42372e'
  c.fillRect(0, 490, 16, 22)
})
pinMat.emissive = new T.Color(0xffeadc).multiplyScalar(0.13)
export function pinModel(parent: T.Object3D) {
  return mesh(parent, pinGeo, pinMat)
}
export const names = ['Russet', 'Spring', 'Hot yam']
export const details = ['Steady roll', 'Bank off the rails', 'Bursts on impact']
export const hues = [0xffbd3a, 0x71f5e9, 0xff5939]
const palettes = [
  ['#e79942', '#ffc663', '#925129', '#492220', '#ff7742'],
  ['#8552c7', '#b896fe', '#57306e', '#281737', '#fe82bd'],
  ['#a42a4a', '#ed6151', '#75182d', '#380e23', '#fe894d'],
]
function peel(kind: Kind) {
  return canvas(1536, 768, (c) => {
    const [lo, hi, spot, dark, cheek] = palettes[kind]
    const g = c.createLinearGradient(0, 85, 0, 700)
    g.addColorStop(0, hi)
    g.addColorStop(0.5, hi)
    g.addColorStop(1, lo)
    c.fillStyle = g
    c.fillRect(0, 0, 1536, 768)
    let seed = 241
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    function ellipse(x: number, y: number, w: number, h: number, fill: string, angle = 0) {
      c.beginPath()
      c.ellipse(x, y, w, h, angle, 0, PI * 2)
      c.fillStyle = fill
      c.fill()
    }
    for (let i = 0; i < 25000; i++)
      ellipse(
        rand() * 1536,
        rand() * 768,
        rand() * 1.5 + 1,
        rand() * 1.2 + 0.4,
        rand() > 0.5 ? spot + '18' : '#fff7cb20'
      )
    for (let i = 0; i < 78; i++) {
      const x = rand() * 1536,
        y = rand() * 768
      if (Math.abs(x - 384) < 190 && Math.abs(y - 375) < 125) continue
      const r = rand() * 10 + 4,
        a = rand() - 0.5
      ellipse(x, y + 4, r + 1, r * 0.61, '#ffec9e83', a)
      ellipse(x, y, r, r * 0.6, spot + '99', a)
      ellipse(x - 1, y - 1, r * 0.78, r * 0.33, spot + '8a', a)
    }
    c.translate(384, 369)
    c.lineCap = 'round'
    for (const s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      ellipse(135, 45, 35, 18, cheek + 'cc')
      for (const x of [123, 136, 149]) ellipse(x, 44, 2.5, 8, '#fff3ae88', 0.4)
      if (kind === 1) {
        c.beginPath()
        c.moveTo(58, 15)
        c.lineTo(91, -6)
        c.lineTo(58, -27)
        c.strokeStyle = dark
        c.lineWidth = 14
        c.stroke()
      } else {
        ellipse(83, -7, 22, 34, dark)
        ellipse(77, -22, 8, 9, '#ffffea')
        ellipse(92, 10, 4, 5, '#ffd490')
      }
      if (kind === 2 || kind === 0) {
        c.beginPath()
        c.moveTo(56, kind === 2 ? -40 : -64)
        c.quadraticCurveTo(79, -71, 102, kind === 2 ? -76 : -65)
        c.lineWidth = kind === 2 ? 12 : 7
        c.strokeStyle = dark
        c.stroke()
      }
      c.restore()
    }
    c.beginPath()
    c.moveTo(-35, 21)
    c.quadraticCurveTo(0, kind === 2 ? 44 : 30, 35, 21)
    c.bezierCurveTo(29, 86, -29, 86, -35, 21)
    c.fillStyle = dark
    c.fill()
    c.clip()
    ellipse(4, 68, 28, 21, '#ff7466')
    if (kind === 2) ellipse(-5, 28, 45, 12, '#fffce3')
  })
}
function leaf(p: T.Object3D, s: number, hue: number) {
  const a = group(p, 0, 0.226, 0)
  a.rotation.z = s * 0.87
  a.rotation.x = s * 0.23
  const size = s > 0 ? 0.87 : 1.1
  a.scale.setScalar(size)
  const g = new T.SphereGeometry(1, 22, 18)
  const pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    pos.setXYZ(i, x * 0.048 * (1 - y * y * 0.6), 0.069 + y * 0.069, z * 0.018 + 0.022 * (x * x - y * y * 0.32))
  }
  g.computeVertexNormals()
  const sprig = mesh(a, g, toon(paint(hue), 'leaf'))
  inkLine(sprig, 0.0017)
  tube(a, 0xd3ec53, [V(0, 0, 0.012), V(0, 0.07, 0.02), V(0, 0.11, 0.015)], 0.0025)
}
const skins = [peel(0), peel(1), peel(2)]
export function potato(parent: T.Object3D, k: Kind) {
  const p = group(parent)
  const geo = new T.SphereGeometry(RAD, 64, 48),
    pos = geo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const bump =
      1 + 0.024 * sin(29 * x + 8 * y) * cos(22 * z + 9 * x) * sin(19 * y - 6 * z) + 0.025 * sin(10 * z + 11 * y)
    pos.setXYZ(i, (x - 0.41 * y * y) * bump * (1 - 0.27 * y), y * 1.065 * bump, z * 0.93 * bump)
  }
  geo.computeVertexNormals()
  const m = toon(paint(0xffffff, 0.65), 'potato')
  m.map = skins[k]
  const body = mesh(p, geo, m)
  inkLine(body, 0.0024)
  if (k === 2) {
    const cap = oval(p, 0xffab21, -0.009, 0.225, 0, 0.104, 0.035, 0.1)
    inkLine(cap, 0.002)
    for (let i = 0; i < 7; i++) {
      const a = (2 * PI * i) / 7
      oval(p, 0xffca42, 0.064 * cos(a), 0.246 + 0.011 * sin(4 * a), 0.052 * sin(a), 0.036, 0.036, 0.037)
    }
    const butterPat = mesh(p, new T.BoxGeometry(0.068, 0.027, 0.073), milk, -0.01, 0.289, 0)
    butterPat.rotation.set(0.14, 0.54, -0.15)
    tube(p, 0xffbc25, [V(0.032, 0.248, 0.093), V(0.041, 0.233, 0.117), V(0.052, 0.198, 0.135)], 0.014)
    oval(p, butter, 0.052, 0.199, 0.135, 0.016, 0.023, 0.016)
  } else {
    leaf(p, -1, k === 0 ? 0x79bd2b : 0x08bfac)
    leaf(p, 1, k === 0 ? 0xaad82a : 0x5cffe0)
    if (k === 1) {
      const band = mesh(p, new T.TorusGeometry(0.178, 0.019, 10, 64), basic(0x8bffed), 0, 0.147, 0)
      band.rotation.x = PI / 2
      band.scale.y = 0.94
      oval(p, coral, 0.16, 0.147, -0.084, 0.036, 0.035, 0.032)
    }
  }
  return p
}
