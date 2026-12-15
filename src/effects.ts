import * as T from 'three'
import { V, PI, sin, cos, group, mesh, basic, butter, coral, milk, haze, put, clamp } from './gfx'
import { D, bank, type Kind, type Point } from './lane'
import { prefs } from './prefs'
import { hues } from './props'

const star = new T.Shape()
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.459 : 1
  const a = (i / 5) * PI
  if (i) star.lineTo(sin(a) * r, cos(a) * r)
  else star.moveTo(0, 1)
}
const starGeo = new T.ShapeGeometry(star)
const chipGeo = new T.BoxGeometry(0.78, 1.6, 0.15)
const colors = [butter, milk, coral, 0x58eeed, 0xf55281, 0xa7dd42]
const spark = new T.SphereGeometry(1, 8, 6)
const rand = (n: number) => n * (Math.random() * 2 - 1)
export function effects(scene: T.Scene) {
  const guide = group(scene)
  const halo = basic(0xfffcdd)
  const core = basic(0x116162)
  const dot = new T.CircleGeometry(0.044, 16)
  const disc = new T.CircleGeometry(0.065, 16)
  const points = Array.from({ length: 24 }, () => {
    const p = group(guide)
    mesh(p, dot, halo, 0, 0.024, 0, false).rotation.x = -PI / 2
    mesh(p, disc, core, 0, 0.021, 0, false).rotation.x = -PI / 2
    return p
  })
  const target = group(guide)
  const mark = mesh(target, new T.RingGeometry(0.178, 0.225, 32), halo, 0, 0.026, 0, false)
  mark.rotation.x = -PI / 2
  const arr = mesh(target, new T.ConeGeometry(0.077, 0.133, 5), halo, 0, 0.19, 0, false)
  arr.rotation.x = PI
  const spot = mesh(target, new T.RingGeometry(0.155, 0.244, 32), core, 0, 0.022, 0, false)
  spot.rotation.x = -PI / 2
  const pool = Array.from({ length: 124 }, () => {
    const mat = basic(0xffefac)
    mat.side = T.DoubleSide
    const obj = mesh(scene, spark, mat, 0, 0, 0, false)
    obj.visible = false
    return { obj, life: 0, velocity: V(), g: 0, r: 1, age: 1, spin: 0, mat }
  })
  let index = 0
  const add = (
    p: Point,
    geo: T.BufferGeometry,
    color: number,
    duration: number,
    radius: number,
    velocity: T.Vector3,
    g: number
  ) => {
    const a = pool[index++ % pool.length]
    a.obj.visible = true
    a.obj.geometry = geo
    a.obj.position.copy(p)
    a.obj.rotation.set(0, 0, rand(PI))
    a.velocity.copy(velocity)
    a.life = duration
    a.age = 0
    a.r = radius
    a.obj.scale.setScalar(a.r)
    a.g = g
    a.spin = rand(12)
    a.mat.color.set(color)
  }
  const flashMat = new T.SpriteMaterial({
    map: haze,
    color: 0xff871c,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const fire = put(scene, new T.Sprite(flashMat))
  const gleam = group(scene)
  const rays = Array.from({ length: 18 }, (_, i) => {
    const shape = new T.Shape()
    shape.moveTo(-0.022, 0.54)
    shape.lineTo(0, i % 2 ? 1.14 : 0.88)
    shape.lineTo(0.031, 0.46)
    shape.closePath()
    const mat = basic(i % 3 === 0 ? 0xffce24 : 0xfff2ba)
    mat.transparent = true
    mat.depthWrite = false
    mat.side = T.DoubleSide
    const ray = mesh(gleam, new T.ShapeGeometry(shape), mat, 0, 0, 0, false)
    ray.rotation.z = (i * PI) / 9 + 0.053 * sin(i * 54)
    return ray
  })
  let burst = 10,
    amplitude = 1
  const waveMat = new T.MeshBasicMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    color: 0xffe98f,
  })
  const wave = mesh(scene, new T.RingGeometry(0.895, 1, 56), waveMat, 0, 0, 0, false)
  wave.rotation.x = -PI / 2
  function pop(p: Point, large = false) {
    gleam.position.copy(p)
    amplitude = large ? 1.72 : 1
    burst = 0
    fire.position.copy(p)
    wave.position.set(p.x, 0.071, p.z)
    const speed = large ? 1.5 : 0.86
    for (let i = 0; i < (large ? 56 : 20); i++) {
      const v = V(rand(3), 1.3 + Math.random() * 4.1, rand(2.6)).multiplyScalar(speed)
      add(
        p,
        i % 3 ? starGeo : spark,
        [butter, milk, coral][i % 3],
        0.32 + Math.random() * 0.36,
        (0.015 + Math.random() * 0.047) * (i % 3 ? 1 : 0.5) * speed,
        v,
        8
      )
    }
  }
  function confetti(z: number) {
    for (let i = 0; i < 96; i++) {
      const side = i % 2 ? 1 : -1
      add(
        V(side * 1.54, 0.76, z + rand(0.58)),
        i % 3 === 0 ? starGeo : chipGeo,
        colors[i % colors.length],
        1.28 + Math.random() * 0.78,
        0.024 + Math.random() * 0.035,
        V(-side * (0.76 + Math.random() * 1.7), 1.85 + Math.random() * 4.5, rand(1.29)),
        6.65
      )
    }
  }
  const tail = Array.from({ length: 18 }, (_, i) => {
    const material = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.22 * (1 - i / 18),
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const part = mesh(scene, spark, material, 0, 0, 0, false)
    part.scale.setScalar(0.202 * (1 - i / 20))
    part.visible = false
    return part
  })
  function tick(
    t: number,
    dt: number,
    aim: number,
    kind: Kind,
    pos: T.Vector3,
    aiming: boolean,
    flying: boolean
  ) {
    guide.visible = aiming
    if (aiming) {
      target.scale.setScalar(prefs.contrast ? 1.36 : 1)
      halo.color.set(prefs.contrast ? 0xffffa8 : kind === 0 ? 0xfffee7 : hues[kind]).multiplyScalar(1.64)
      core.color.set(prefs.contrast ? 0x010414 : kind === 2 ? 0x8c1720 : 0x174557)
      points.forEach((p, i) => {
        const z = 0.46 + (i + ((t * 1.5) % 1)) * 0.55
        const x = (aim * z) / D
        p.position.set(kind === 1 ? bank(x) : x, 0, -z)
        p.scale.setScalar(prefs.contrast ? 1.55 : 1 + 0.27 * sin(1.2 * i - t * 6))
      })
      target.position.set(kind === 1 ? bank(aim) : aim, 0, -D + 0.47)
      arr.position.y = 0.23 + 0.04 * sin(4 * t)
    }
    if (flying) {
      for (let i = tail.length - 1; i > 0; i--) {
        tail[i].visible = tail[i - 1].visible
        tail[i].position.copy(tail[i - 1].position)
        ;(tail[i].material as T.MeshBasicMaterial).color.set(hues[kind])
      }
      tail[0].visible = true
      tail[0].position.copy(pos)
      add(pos, spark, hues[kind], 0.22, 0.012 + Math.random() * 0.033, V(rand(1.6), rand(1.6), 2), 1.2)
    } else for (const item of tail) item.visible = false
    for (const a of pool) {
      if (!a.obj.visible) continue
      a.age += dt
      if (a.age > a.life) {
        a.obj.visible = false
        continue
      }
      a.obj.scale.setScalar(a.r * clamp((a.life - a.age) * 4))
      a.obj.rotation.z += dt * a.spin
      a.obj.rotation.y += dt * a.spin * 0.48
      a.velocity.y -= dt * a.g
      a.obj.position.addScaledVector(a.velocity, dt)
    }
    burst += dt
    gleam.visible = burst < 0.32
    if (gleam.visible) {
      gleam.scale.setScalar(amplitude * (1.13 - Math.exp(-burst * 14)))
      for (const ray of rays) (ray.material as T.MeshBasicMaterial).opacity = clamp(1.15 - burst * 3.8)
    }
    wave.visible = fire.visible = burst < 0.43
    if (fire.visible) {
      fire.scale.setScalar(amplitude * (1.34 + burst * 7))
      flashMat.opacity = Math.max(0, 1.5 - 6 * burst)
      wave.scale.setScalar(5.4 * burst)
      waveMat.opacity = clamp(1 - 2.56 * burst)
    }
  }
  return {
    tick,
    pop,
    confetti,
    clear() {
      pool.forEach((a) => (a.obj.visible = false))
      burst = 10
    },
  }
}
