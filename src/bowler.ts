import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { V, group, shadow, inkLine, asset, PI, blend, clamp, sin, cos, smooth } from './gfx'
import { expression, glasses, type Mood } from './face'
import data from './rig.json'

type Side = 'R' | 'L'
type Joint = keyof typeof data.joints
const joints = Object.fromEntries(
  Object.entries(data.joints).map(([key, p]) => [key, V().fromArray(p)])
) as Record<Joint, T.Vector3>
const delta = (a: T.Vector3, b: T.Vector3) => b.clone().sub(a)
const between = (a: T.Vector3, b: T.Vector3) =>
  new T.Quaternion().setFromUnitVectors(a.normalize(), b.normalize())
const rotation = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'))

function axis(dir: T.Vector3, palm: T.Vector3) {
  const x = dir.clone().normalize(),
    z = x.clone().cross(palm).normalize()
  const y = z.clone().cross(x)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
}
function bend(origin: T.Vector3, target: T.Vector3, pole: T.Vector3, upper: number, lower: number) {
  const dir = delta(origin, target)
  const d = clamp(dir.length(), Math.abs(upper - lower) + 0.0002, upper + lower - 0.0002)
  dir.normalize()
  const run = (upper * upper + d * d - lower * lower) / (2 * d)
  const normal = pole.addScaledVector(dir, -dir.dot(pole)).normalize()
  const elbow = origin
    .clone()
    .addScaledVector(dir, run)
    .addScaledVector(normal, Math.sqrt(Math.max(0, upper * upper - run * run)))
  target.copy(origin).addScaledVector(dir, d)
  return elbow
}
export type Stance = {
  pose: 'cover' | 'approach' | 'roll' | 'reaction'
  t: number
  aim: number
  power: number
  crouch: number
  balance: number
  trail: number
  reactionAge: number
  swing: number
  follow: number
  won: boolean
  missed: boolean
  raw?: boolean
  face?: Mood
  specs?: boolean
  spin?: number
}
export async function captain(scene: T.Scene) {
  const gltf = await new GLTFLoader().loadAsync(asset('captain.glb'))
  const root = group(scene)
  root.add(gltf.scene)
  const bones = {} as Record<Joint, T.Bone>,
    body: T.SkinnedMesh[] = []
  gltf.scene.traverse((o) => {
    if (o instanceof T.Bone) bones[o.name as Joint] = o
    if (o instanceof T.SkinnedMesh) body.push(o)
  })
  const nose = V().fromArray(data.head.nose)
  const faces = body.map((obj) => {
    obj.castShadow = true
    obj.receiveShadow = true
    obj.frustumCulled = false
    const m = obj.material as T.MeshStandardMaterial
    m.roughness = 0.85
    m.metalness = 0
    m.metalnessMap = null
    m.normalScale.setScalar(0.54)
    if (m.map) m.map.anisotropy = 4
    const face = expression(m, nose)
    inkLine(obj, 0.00275)
    return face
  })
  const specs = glasses(bones.head, delta(joints.head, nose))
  const feet = { R: shadow(scene, 0.45, 0.59, 0.82), L: shadow(scene, 0.45, 0.59, 0.82) }
  const contact = shadow(scene, 1.39, 0.78, 0.39)
  const left: Side = 'L',
    right: Side = 'R'
  const handAxes = {} as Record<Side, T.Quaternion>
  const fingers = {} as Record<Side, T.Vector3>
  for (const side of [left, right]) {
    const h = data.hands[side]
    fingers[side] = delta(joints[`hand${side}`], V().fromArray(h.c))
    handAxes[side] = axis(fingers[side], V().fromArray(h.palm)).invert()
  }
  function place(
    side: Side,
    arm: boolean,
    from: T.Vector3,
    to: T.Vector3,
    pole: T.Vector3,
    parent: T.Quaternion,
    end: T.Quaternion
  ) {
    const upper = arm ? (`arm${side}` as const) : (`leg${side}` as const)
    const lower = arm ? (`fore${side}` as const) : (`shin${side}` as const)
    const last = arm ? (`hand${side}` as const) : (`foot${side}` as const)
    const u = delta(joints[upper], joints[lower]),
      v = delta(joints[lower], joints[last])
    const mid = bend(from, to, pole, u.length(), v.length())
    const a = between(u, delta(from, mid)),
      b = between(v, delta(mid, to))
    bones[upper].quaternion.copy(parent).invert().multiply(a)
    bones[lower].quaternion.copy(a).invert().multiply(b)
    bones[last].quaternion.copy(b).invert().multiply(end)
  }
  const palmPose = (side: Side, dir: T.Vector3, up: T.Vector3) => axis(dir, up).multiply(handAxes[side])
  const stand = V()
  const solve = (s: Stance, ball: T.Object3D) => {
    const { t, power, pose, aim, swing, follow } = s
    const cover = pose === 'cover',
      reaction = pose === 'reaction',
      celebrate = reaction && s.won
    const play = !cover && !reaction
    const breathe = sin(t * 2.83),
      sway = sin(t * 1.68)
    const step = play ? smooth(swing) : 0
    const wind = play ? power * (1 - step) : 0
    const low = play ? s.crouch : 0,
      wide = play ? s.balance : 0,
      trail = play ? s.trail : 0
    const r = s.reactionAge
    const flight = clamp((r - 0.18) / 0.46)
    const jump = celebrate ? 0.144 * 4 * flight * (1 - flight) : 0
    const dip = celebrate ? 0.066 * (sin(PI * clamp(r / 0.18)) + 0.72 * sin(PI * clamp((r - 0.64) / 0.24))) : 0
    const cheer = celebrate ? smooth((r - 0.08) / 0.32) * (1 - 0.24 * smooth((r - 0.7) / 0.54)) : 0
    const slump = reaction && s.missed ? smooth(r / 0.36) * (1 - 0.52 * smooth((r - 0.6) / 0.7)) : 0
    const walk = play ? 0.42 * step + 0.11 * low : 0
    const rock = play ? (trail - wide) * 0.13 : 0
    stand.set(
      cover ? 0.03 : reaction ? -0.32 : -0.45 + aim * 0.044 + rock,
      0,
      cover ? 1.53 : reaction ? 1.19 : 1.31 - walk
    )
    root.position.copy(stand)
    root.rotation.y = cover ? -0.58 + (s.spin ?? 0) : reaction ? 0.43 : PI - aim * 0.061
    root.updateMatrix()
    const bob = 0.009 * breathe - 0.039 - 0.154 * low - 0.045 * step + jump - dip - 0.034 * slump
    const roll = cover ? 0.041 + 0.018 * sway : -0.09 * low + 0.09 * follow + rock
    const hip = rotation(0.03 * low, -0.15 * wind, roll * 0.26)
    const torso = rotation(
      0.051 + 0.23 * wind + 0.47 * step - 0.19 * cheer + 0.11 * slump + dip * 1.5,
      -0.23 * wind + 0.18 * step,
      roll
    )
    const base = joints.hips.clone().add(V(0.016 * sway, bob, 0))
    const upper = delta(joints.hips, joints.torso).applyQuaternion(hip).add(base)
    bones.hips.position.copy(base)
    bones.hips.quaternion.copy(hip)
    bones.torso.quaternion.copy(hip).invert().multiply(torso)
    const nod = cover
      ? 0.058 + 0.031 * breathe
      : reaction
        ? s.missed
          ? 0.04 + 0.31 * slump
          : -0.085 * cheer
        : 0.05 + 0.08 * low
    bones.head.quaternion
      .copy(torso)
      .invert()
      .multiply(
        rotation(
          nod,
          cover ? 0.13 + 0.057 * sway : play ? -0.035 * aim : 0,
          cover ? 0.073 + 0.036 * sway : reaction ? 0.13 * breathe : roll * 0.59
        )
      )
    let mood: Mood = play ? 'focus' : s.missed && reaction ? 'oops' : 'smile'
    if (celebrate || (cover && t % 7.2 > 5.45)) mood = 'laugh'
    else if (cover && t % 7.2 > 2.7 && t % 7.2 < 3.38) mood = 'wink'
    faces.forEach((f) => f(s.face ?? mood, t, !s.raw))
    specs.visible = s.specs !== false
    contact.position.set(stand.x, 0.009, stand.z)
    for (const side of [left, right]) {
      const sign = side === 'L' ? 1 : -1
      const leg = joints[`leg${side}`]
      const from = delta(joints.hips, leg).applyQuaternion(hip).add(base)
      const to = joints[`foot${side}`].clone()
      const lift = side === 'R' ? trail * 0.132 + step * 0.103 : play ? 0.083 * sin(PI * step) : 0
      to.x += sign * (0.038 + 0.062 * low) + (side === 'R' ? 0.266 * step * trail : 0)
      to.z += sign * 0.07 + (side === 'L' ? -0.11 * low + 0.148 * step : -0.101 * low - 0.148 * step)
      if (side === 'L') to.z += 0.12 * (smooth(step * 1.45) - step)
      to.y += lift + jump
      place(side, false, from, to, V(sign * 0.22, 0, 1), hip, rotation(lift * 3, 0.15 * sign, 0))
      const pt = to
        .clone()
        .add(V(0, 0, 0.042))
        .applyMatrix4(root.matrix)
      feet[side].position.set(pt.x, 0.009, pt.z)
      ;(feet[side].material as T.MeshBasicMaterial).opacity = 0.84 - lift - jump
      const shoulder = delta(joints.torso, joints[`arm${side}`]).applyQuaternion(torso).add(upper)
      const show = cheer * 0.91
      if (side === 'L' || reaction) {
        const out = clamp(0.94 * wide + 0.18 * step + show)
        const hand = shoulder
          .clone()
          .add(
            V(
              sign * blend(0.087, 0.349, out),
              blend(-0.321, celebrate ? 0.4 : 0.021, out),
              0.089 + 0.016 * sway + 0.11 * wind
            )
          )
        const q = palmPose(
          side,
          V(sign * (0.09 + 0.82 * out), -1 + out * (celebrate ? 2 : 0.99), 0.22),
          V(-sign * (1 - out), -out, 0)
        )
        place(side, true, shoulder, hand, V(0.83 * sign, -0.48, -1), torso, q)
      } else {
        const long = 0.016 * sway
        const windArc = smooth(power * 1.08)
        const stroke = blend(step, swing * swing, smooth((windArc - 0.5) * 2))
        const phi = blend(blend(1.48, -1.16, windArc), 0.155, stroke) + 1.61 * follow
        const along = V(-0.19, -cos(phi), sin(phi)).normalize()
        const palm = V(cover ? 0.09 : -0.115, sin(phi), cos(phi)).normalize()
        const offset = V(cover ? -0.204 : -0.265, -cos(phi) * 0.354, sin(phi) * 0.291)
        const wrist = shoulder.clone().add(offset)
        if (cover) wrist.copy(shoulder).add(V(-0.294 + long, -0.151 + 0.016 * breathe, 0.135))
        const dir = cover ? V(-0.58, 0.06, 0.86) : along.clone().add(V(0.21, 0, 0))
        const q = palmPose(side, dir, palm)
        place(side, true, shoulder, wrist, V(-0.69, -0.99, -0.64), torso, q)
        if (pose !== 'roll') {
          const center = wrist.clone().add(fingers[side].clone().applyQuaternion(q))
          center.addScaledVector(palm, cover ? 0.229 : 0.206)
          if (cover) center.y += 0.008 + 0.012 * breathe
          ball.position.copy(center).applyMatrix4(root.matrix)
          ball.rotation.set(cover ? 0.025 : -0.1, cover ? -0.42 + 0.115 * sway : 0.03, -0.09 - 0.1 * sway)
        }
      }
    }
  }
  return { root, solve }
}
