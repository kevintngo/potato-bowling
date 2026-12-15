import * as T from 'three'
import { PI, V, group, canvas, mesh, oval, paint, basic, tube, toon, sin, cos } from './gfx'

export type Mood = 'smile' | 'focus' | 'laugh' | 'oops' | 'wink'
const lash = '#251629'
type Pen = CanvasRenderingContext2D
function draw(c: Pen, mood: Mood, blink: boolean) {
  c.clearRect(0, 0, 768, 512)
  c.save()
  c.translate(384, 276)
  function pill(x: number, y: number, w: number, h: number, color: string | CanvasGradient, a = 0) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, a, 0, PI * 2)
    c.fill()
  }
  function stroke(path: string, w: number, color = lash) {
    c.strokeStyle = color
    c.lineWidth = w
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.stroke(new Path2D(path))
  }
  const laugh = mood === 'laugh',
    oops = mood === 'oops',
    determined = mood === 'focus'
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    const blush = c.createRadialGradient(188, 19, 0, 188, 19, 100)
    blush.addColorStop(0, '#fd5963b5')
    blush.addColorStop(0.75, '#fd59632c')
    blush.addColorStop(1, '#fa515a00')
    pill(188, 19, 96, 49, blush)
    for (let i = 0; i < 4; i++) stroke('M' + (157 + i * 16) + ' 11 l-10 24', 4, '#de5c54ac')
    c.translate(143, -66)
    const closed = blink || laugh || (mood === 'wink' && s > 0)
    if (closed) {
      stroke('M-63 14 Q-19 -48 64 6', 18)
      stroke('M-54 15 Q-8 -28 57 11', 8, '#562333')
      stroke('M38 -5 Q60 -4 66 -19 M22 -9 Q34 -10 42 -27', 7)
    } else {
      const path = new Path2D('M-65 16 C-66 -74 42 -77 67 -17 C64 50 -17 66 -65 16Z')
      c.fillStyle = '#fff7e6'
      c.fill(path)
      c.save()
      c.clip(path)
      c.translate(-5, 0)
      const iris = c.createLinearGradient(0, -42, 0, 46)
      iris.addColorStop(0, '#24172a')
      iris.addColorStop(0.46, '#522722')
      iris.addColorStop(1, '#cc7740')
      pill(0, 0, 49, 51, lash)
      pill(0, -1, 43, 49, iris)
      pill(0, -6, 31, 36, '#261727')
      pill(-s * 15, -22, 13, 14, '#fff')
      pill(s * 20, 9, 6.5, 6.5, '#fffbda')
      pill(-s * 6, 33, 12, 4.8, '#ffb558')
      c.restore()
      stroke('M-65 11 C-58 -50 19 -77 66 -17', 15)
      stroke('M51 -30 Q73 -25 79 -41 M36 -39 Q50 -44 54 -56', 7)
      stroke('M-41 32 Q-12 50 32 33', 4, '#5e2e2f')
    }
    const brow = determined
      ? 'M-64 -69 Q-8 -106 49 -112'
      : oops
        ? 'M-59 -119 Q-5 -82 50 -77'
        : 'M-49 -101 Q-9 -128 52 -99'
    stroke(brow, 14, '#381e24')
    c.restore()
  }
  if (oops) pill(0, 92, 31, 38, '#682631')
  else if (determined) stroke('M-48 92 Q-3 110 40 82', 10)
  else {
    const mouth = new Path2D(
      laugh ? 'M-74 62 Q-17 78 74 57 C67 176 -58 185 -74 62Z' : 'M-60 72 Q-4 94 60 69 C42 141 -41 148 -60 72Z'
    )
    c.save()
    c.fillStyle = '#611f34'
    c.fill(mouth)
    c.clip()
    pill(14, laugh ? 136 : 137, 64, 38, '#ff7770')
    pill(-8, 62, 79, 27, '#fffbeb')
    c.restore()
    c.strokeStyle = '#45182a'
    c.lineWidth = 6
    c.stroke(mouth)
  }
  c.restore()
}

export function expression(material: T.MeshStandardMaterial, nose: T.Vector3) {
  const map = canvas(768, 512, (c) => draw(c, 'smile', false))
  const c = (map.image as HTMLCanvasElement).getContext('2d')!
  const enabled = { value: 1 }
  const stylize = toon(material, 'expressions').onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    stylize.call(material, shader, renderer)
    shader.uniforms.inkArt = { value: map }
    shader.uniforms.nose = { value: nose }
    shader.uniforms.painted = enabled
    shader.vertexShader =
      'varying vec3 restPos;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrestPos=position;')
    shader.fragmentShader =
      'uniform sampler2D inkArt; uniform vec3 nose; uniform float painted; varying vec3 restPos;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 delta=restPos-nose;
      vec2 uvFace=delta.xy/vec2(.46,.30667)+vec2(.5,.46094);
      vec4 ink=texture2D(inkArt,uvFace);
      float mask=smoothstep(-.129,-.087,delta.z)*smoothstep(.18,.42,diffuseColor.r)*painted;
      diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a*mask);
    `
      )
  }
  let prev = ''
  return (mood: Mood, t: number, visible = true) => {
    enabled.value = visible ? 1 : 0
    const blink = t % 3.88 < 0.13 || t % 9.75 < 0.09
    const key = mood + blink
    if (prev === key) return
    draw(c, mood, blink)
    prev = key
    map.needsUpdate = true
  }
}
export function glasses(head: T.Bone, offset: T.Vector3) {
  const root = group(head)
  root.position.copy(offset)
  const brass = paint(0xb57027, 0.25, 0.38)
  const frame = paint(0x52311f, 0.29, 0.28)
  const lens = new T.MeshBasicMaterial({
    color: 0xb2ebf8,
    opacity: 0.026,
    transparent: true,
    depthWrite: false,
  })
  for (const sign of [-1, 1]) {
    const rim = group(root, sign * 0.095, 0.037, -0.009)
    rim.rotation.y = sign * 0.112
    const r = 0.083
    mesh(rim, new T.TorusGeometry(r, 0.0057, 10, 56), frame)
    mesh(rim, new T.TorusGeometry(r, 0.00265, 8, 56), brass, 0, 0, 0.004)
    mesh(rim, new T.CircleGeometry(0.082, 52), lens, 0, 0, 0, false)
    const sheen = basic(0xfff8d6)
    sheen.transparent = true
    sheen.opacity = 0.78
    tube(
      rim,
      sheen,
      [1.84, 2.07, 2.25].map((a) => V(r * cos(a), r * sin(a), 0.007)),
      0.00195
    )
    oval(rim, brass, sign * 0.088, 0.015, 0, 0.013, 0.008, 0.007)
    tube(
      rim,
      brass,
      [
        V(sign * 0.09, 0.016, 0),
        V(sign * 0.106, 0.014, -0.044),
        V(sign * 0.119, 0.004, -0.16),
        V(sign * 0.123, -0.024, -0.177),
      ],
      0.0048
    )
  }
  tube(root, frame, [V(-0.014, 0.044, 0.005), V(0, 0.05, 0.007), V(0.014, 0.044, 0.005)], 0.0047)
  return root
}
