import R from '@dimforge/rapier3d-compat'

export type Kind = 0 | 1 | 2
export type Point = { x: number; y: number; z: number }
export type Pin = { x: number; z: number; id: number }
export const D = 14.4,
  W = 1.38,
  RAD = 0.226,
  STEP = 1 / 120
export const rack: Pin[] = []
for (let row = 0; row < 4; row++)
  for (let j = 0; j <= row; j++) rack.push({ id: rack.length, x: (j - row / 2) * 0.475, z: -D - row * 0.417 })
export const profile = [
  [0, 0],
  [0.088, 0],
  [0.094, 0.01],
  [0.119, 0.076],
  [0.14, 0.153],
  [0.144, 0.205],
  [0.141, 0.24],
  [0.133, 0.282],
  [0.117, 0.328],
  [0.086, 0.402],
  [0.067, 0.464],
  [0.063, 0.51],
  [0.067, 0.556],
  [0.078, 0.592],
  [0.085, 0.638],
  [0.081, 0.672],
  [0.068, 0.698],
  [0.04, 0.72],
  [0, 0.728],
]
const hull = (from: number, to: number, base: number) => {
  const v: number[] = []
  for (const [r, y] of profile.slice(from, to))
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      v.push(Math.cos(a) * r, y - base, Math.sin(a) * r)
    }
  return new Float32Array(v)
}
const hulls = [hull(1, 12, 0), hull(11, 18, 0)]
export function bank(x: number) {
  const edge = W - RAD
  return Math.abs(x) < edge ? x : Math.sign(x) * (edge * 2 - Math.abs(x))
}
export type Shot = {
  origin: Point
  kind: Kind
  target: number
  power: number
}
export type Hit = 'floor' | 'bounce' | 'pins' | 'boom' | 'gutter'
export class Lane {
  world = new R.World({ x: 0, y: -13, z: 0 })
  pins = new Map<number, R.RigidBody>()
  ball: R.RigidBody
  events = new R.EventQueue(true)
  private time = 0
  private age = -1
  private tapped = false
  private floor = false
  private banked = false
  hit = false
  gutter = false
  done = false
  shot: Shot
  constructor(standing: Pin[], shot: Shot) {
    this.shot = shot
    const w = this.world
    w.timestep = STEP
    w.numSolverIterations = 6
    w.integrationParameters.maxCcdSubsteps = 3
    const board = (
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      f: number,
      b: number
    ) => {
      w.createCollider(
        R.ColliderDesc.cuboid(sx, sy, sz).setTranslation(x, y, z).setFriction(f).setRestitution(b)
      )
    }
    board(0, -0.2, -7.3, W, 0.2, 9.2, 0.21, 0.08)
    for (const s of [-1, 1]) {
      board(s * (W + 0.27), -0.4, -7.3, 0.27, 0.15, 9.2, 0.09, 0.02)
      board(s * (W + 0.59), 0.09, -7.3, 0.05, 0.45, 9.2, 0.12, 0.24)
    }
    board(0, 0.2, -16.99, 2, 0.83, 0.1, 0.6, 0)
    for (const { id, x, z } of standing) {
      const pin = w.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(x, 0.001, z)
          .setCcdEnabled(true)
          .setLinearDamping(0.46)
          .setAngularDamping(0.62)
      )
      for (const [i, h] of hulls.entries()) {
        w.createCollider(
          R.ColliderDesc.convexHull(h)!
            .setMass(i === 0 ? 1.05 : 0.25)
            .setFriction(0.34)
            .setRestitution(0.29),
          pin
        )
      }
      this.pins.set(id, pin)
    }
    const { origin: o, kind, target, power } = shot
    const speed = (6.7 + power * 6.8) * (kind === 1 ? 1.09 : 1)
    const side = (speed * (target - o.x)) / (D + o.z)
    this.ball = w.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(o.x, Math.max(RAD + 0.012, o.y), o.z)
        .setLinvel(side, 0.12 + power * 0.25, -speed)
        .setAngvel({ x: -speed / RAD, y: -side * 0.7, z: -side / RAD })
        .setCcdEnabled(true)
    )
    w.createCollider(
      R.ColliderDesc.ball(RAD)
        .setFriction(0.24)
        .setMass(kind === 0 ? 4.15 : 3.9)
        .setRestitution(0.18)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
      this.ball
    )
  }
  step(onHit: (event: Hit, pos: Point) => void) {
    if (this.done) return
    this.time += STEP
    const b = this.ball,
      w = this.world
    const { kind } = this.shot
    w.step(this.events)
    const p = b.translation(),
      v = b.linvel()
    let strike = false
    this.events.drainCollisionEvents((a, c, begin) => {
      if (!begin) return
      const other = w.getCollider(a).parent() === null || w.getCollider(c).parent() === null
      if (!other) strike = true
      else if (!this.floor && p.y <= RAD + 0.025) {
        this.floor = true
        onHit('floor', p)
      }
    })
    if (kind === 1 && !this.hit && !this.banked && Math.abs(p.x) >= W - RAD && v.x * p.x > 0) {
      this.banked = true
      b.setLinvel({ x: -v.x, y: 1.48, z: v.z }, true)
      b.setAngvel({ x: v.z / RAD, y: 0, z: v.x / RAD }, true)
      onHit('bounce', p)
    }
    if (!this.hit && !this.gutter && Math.abs(p.x) > W + 0.035) {
      this.gutter = true
      onHit('gutter', p)
    }
    if (kind === 1 && !this.banked && !this.tapped && p.z < -D + 5.7 && !this.hit) {
      this.tapped = true
      b.setLinvel({ x: v.x, y: 2.42, z: v.z }, true)
      onHit('bounce', p)
    }
    if (strike && !this.hit && !this.gutter) {
      this.hit = true
      onHit('pins', p)
      if (kind === 2) {
        onHit('boom', p)
        for (const pin of this.pins.values()) {
          const q = pin.translation(),
            dx = q.x - p.x,
            dz = q.z - p.z,
            r = Math.hypot(dx, dz)
          const imp = Math.max(0, 1.36 - r) * 8
          pin.applyImpulseAtPoint(
            { x: (imp * dx) / (r + 0.06), y: imp * 0.35, z: (imp * (dz - 0.13)) / (r + 0.06) },
            { x: q.x, y: 0.47, z: q.z },
            true
          )
        }
        b.setEnabled(false)
      }
    }
    if (this.age < 0 && (this.hit || p.z < -D - 1.43)) this.age = 0
    if (this.age >= 0) this.age += STEP
    if (this.age > (this.hit ? 1.95 : 0.29) || this.time > 5.35) this.done = true
  }
  survivors() {
    const up: Pin[] = []
    for (const [id, b] of this.pins) {
      const q = b.rotation(),
        p = b.translation()
      if (1 - 2 * (q.x * q.x + q.z * q.z) > 0.75 && p.y > -0.08 && Math.abs(p.x) <= W && p.z > -16.5)
        up.push({ id, x: p.x, z: p.z })
    }
    return up
  }
  free() {
    this.events.free()
    this.world.free()
  }
}
