import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  basic,
  box,
  butter,
  canvas,
  coral,
  cos,
  flatten,
  glow,
  group,
  ink,
  jade,
  mesh,
  milk,
  oval,
  paint,
  panel,
  PI,
  put,
  sea,
  sin,
  texture,
  tube,
  V,
} from './gfx'
import { W, rack } from './lane'
import { pinModel } from './props'

const pitch = 4.28,
  oak = 0x944428,
  walnut = 0x502636,
  blue = 0x102534
const chrome = paint(0xabc2cc, 0.21, 0.48)
const glowBar = basic(0xffede2)
glowBar.color.multiplyScalar(2.2)
const mintBar = basic(0x83ffee)
mintBar.color.multiplyScalar(1.8)
function varnish(scene: T.Scene) {
  const mirror = new Reflector(new T.PlaneGeometry(22, 24), {
    textureWidth: 768,
    textureHeight: 440,
    clipBias: 0.0005,
    multisample: 0,
    shader: {
      name: 'Varnish',
      uniforms: { tDiffuse: { value: null }, textureMatrix: { value: null }, color: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 coords;
        varying vec3 pos;
        void main(){
          coords=textureMatrix*vec4(position,1.);
          pos=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec4 coords;
        varying vec3 pos;
        uniform sampler2D tDiffuse;
        void main(){
          if(pos.z<0. && abs(mod(pos.x+2.14,4.28)-2.14)>1.373)discard;
          vec2 uv=coords.xy/coords.w;
          float f=1.-abs(normalize(cameraPosition-pos).y);
          vec2 d=vec2(.00035,.0017+.003*f);
          vec3 r=texture2D(tDiffuse,uv).rgb*.36;
          for(int i=1;i<4;i++){
            vec2 p=d*float(i);
            r+=(texture2D(tDiffuse,uv+p).rgb+texture2D(tDiffuse,uv-p).rgb)*(.17-.032*float(i));
          }
          gl_FragColor=vec4(r*vec3(1.,.94,.8),.11+.18*pow(f,3.));
          #include <colorspace_fragment>
        }`,
    },
  })
  const m = mirror.material as T.ShaderMaterial
  m.transparent = true
  m.depthWrite = false
  mirror.rotation.x = -PI / 2
  mirror.renderOrder = 1
  put(scene, mirror, 0, 0.004, -4.6)
  return mirror
}
function plant(p: T.Group, x: number, z: number) {
  const g = group(p, x, 0, z)
  mesh(g, new T.CylinderGeometry(0.42, 0.32, 0.65, 24), coral, 0, 0.325)
  mesh(g, new T.CylinderGeometry(0.44, 0.44, 0.07, 24), milk, 0, 0.61)
  mesh(g, new T.CylinderGeometry(0.405, 0.41, 0.1, 24), walnut, 0, 0.61)
  for (let i = 1; i < 17; i++) {
    const a = i * 2.4
    const pivot = group(g, 0, 0.62, 0)
    pivot.rotation.y = a
    const leaf = oval(
      pivot,
      [0x1e7860, 0x75b842, 0x17ac6a, 0xc2d543][i % 4],
      0,
      0.41 + 0.13 * sin(i),
      0.22,
      0.12,
      0.61 + 0.2 * cos(a),
      0.036
    )
    leaf.rotation.x = 0.54 + 0.43 * sin(a)
    leaf.rotation.z = 0.2 * cos(i)
  }
}
function hopper(p: T.Group, x: number) {
  const g = group(p, x, 0, 1.05)
  box(g, sea, 0, 0.24, 0.48, 0.66, 0.48, 2.06, 0.09)
  box(g, coral, 0, 0.44, 0, 0.79, 0.94, 1.23, 0.25)
  box(g, milk, 0, 0.58, 0.015, 0.808, 0.086, 1.25, 0.04)
  box(g, blue, 0, 0.47, 0.59, 0.56, 0.56, 0.09, 0.044)
  box(g, chrome, 0, 0.5, 0.642, 0.48, 0.03, 0.01)
  box(g, milk, 0, 0.68, -0.24, 0.09, 0.47, 0.72, 0.04)
  box(g, ink, 0, 0.832, 0.262, 0.49, 0.17, 0.17, 0.05)
  box(g, sea, 0, 0.898, 0.262, 0.456, 0.048, 0.125, 0.019)
  for (let j = -2; j <= 2; j++)
    box(g, j === 0 ? mintBar : glowBar, j * 0.078, 0.927, 0.26, 0.055, 0.015, 0.055, 0.007)
  for (const side of [-1, 1]) {
    box(g, chrome, side * 0.396, 0.507, 0, 0.008, 0.029, 0.83)
    box(g, ink, side * 0.395, 0.259, 0, 0.015, 0.17, 0.62)
    for (let k = -3; k <= 3; k++)
      box(g, walnut, side * 0.411, 0.259, k * 0.079, 0.02, 0.17, 0.025).rotation.x = -0.18
    const badge = group(g, side * 0.4, 0.735, 0.013)
    badge.rotation.y = (side * PI) / 2
    oval(badge, blue, 0, 0, 0, 0.137, 0.083, 0.013)
    for (const s of [-1, 1]) box(badge, butter, s * 0.151, 0, 0.011, 0.078, 0.021, 0.011)
    oval(badge, butter, 0, 0, 0.018, 0.037, 0.059, 0.014)
    oval(badge, butter, 0, 0, 0.018, 0.078, 0.025, 0.014)
  }
  for (const s of [-1, 1]) {
    tube(
      g,
      chrome,
      [V(0.196 * s, 0.58, 0.4), V(0.196 * s, 0.5, 1.22), V(0.196 * s, 0.53, 2.19), V(0.196 * s, 0.08, 2.26)],
      0.045
    )
    tube(g, blue, [V(0.196 * s, 0.49, 0.4), V(0.196 * s, 0.42, 1.22), V(0.196 * s, 0.43, 2.17)], 0.035)
  }
  for (let i = 0; i < 3; i++) {
    const b = group(g, 0, 0.72, 0.87 + 0.499 * i)
    b.rotation.y = 0.41 * i - 0.52
    oval(b, [butter, 0x844db6, 0xb13053][i], 0, 0, 0, 0.236, 0.225, 0.243)
    for (let j = 0; j < 4; j++)
      oval(b, 0x914928, 0.14 * sin(j * 9), 0.121 * cos(j * 32), 0.203, 0.019, 0.02, 0.02)
    for (const s of [-1, 1]) oval(b, 0x82bb2b, s * 0.043, 0.25, 0, 0.035, 0.086, 0.024).rotation.z = -s * 0.86
  }
}
export async function buildAlley(scene: T.Scene) {
  const [wood, vista, mural, ...ads] = await Promise.all(
    ['maple', 'vista', 'mural', 'print0', 'print1', 'print2'].map(texture)
  )
  const stat = group(scene)
  const muralInk = new T.MeshBasicMaterial({ map: mural })
  const syrup = new T.MeshBasicMaterial({ map: vista, fog: false })
  syrup.color.multiplyScalar(1.48)
  scene.background = new T.Color(0xffc285)
  scene.fog = new T.FogExp2(0xffcb88, 0.0063)
  const warm = put(scene, new T.HemisphereLight(0xe8f2ff, 0xffb782, 1.48))
  warm.position.set(1, 4, 3)
  const sun = put(scene, new T.DirectionalLight(0xffeabd, 2.48), 13, 9.7, -10)
  sun.target = group(scene, -2, 0, -3)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -13, right: 13, bottom: -10, top: 10, near: 0.1, far: 44 })
  sun.shadow.normalBias = 0.014
  sun.shadow.bias = -0.00017
  sun.shadow.radius = 2.4
  sun.shadow.mapSize.set(2048, 2048)
  put(scene, new T.DirectionalLight(0xb1eaff, 1.08), -6, 6, 4)
  put(scene, new T.PointLight(0xffdfb5, 12, 5.5, 2), 0, 2.2, -14.5)
  put(scene, new T.PointLight(0xffeab2, 4.6, 4.5, 2), -1.1, 2.3, 3.15)

  wood.wrapS = wood.wrapT = T.RepeatWrapping
  wood.repeat.set(1, 4.6)
  const laneMat = paint(0xffeddb, 0.46, 0)
  laneMat.map = wood
  laneMat.bumpMap = wood
  laneMat.bumpScale = 0.009
  const approach = wood.clone()
  approach.repeat.set(6.8, 2.65)
  const approachMat = paint(0xffecd9, 0.5)
  approachMat.map = approach
  approachMat.bumpMap = approach
  approachMat.bumpScale = 0.008
  function deck(m: T.Material, x: number, z: number, w: number, d: number) {
    const o = panel(stat, m, x, 0, z, w, d)
    o.rotation.x = -PI / 2
    o.receiveShadow = true
  }
  deck(approachMat, 0, 4.5, 22, 9)
  box(stat, walnut, 0, -0.44, -5, 23, 0.25, 28)
  const darkTone = paint(0x2d2131, 0.33, 0.34)
  const arrow = new T.Shape()
  arrow.moveTo(0, 0.147)
  arrow.lineTo(0.083, -0.102)
  arrow.lineTo(0, -0.063)
  arrow.lineTo(-0.083, -0.102)
  const arrowGeo = new T.ShapeGeometry(arrow)
  const dot = new T.CircleGeometry(0.029, 16)
  for (let i = -2; i <= 2; i++) {
    const x = i * pitch
    deck(laneMat, x, -8.26, W * 2, 16.52)
    box(stat, ink, x, 0.002, -0.032, W * 2, 0.004, 0.057)
    box(stat, coral, x, 0.002, 0.028, W * 2, 0.004, 0.03)
    for (let j = -3; j <= 3; j++) {
      mesh(
        stat,
        arrowGeo,
        j === 0 ? coral : walnut,
        x + j * 0.337,
        0.003,
        -4.2 + 0.29 * Math.abs(j),
        false
      ).rotation.x = -PI / 2
      for (const z of [-2.13, 0.58, 2.69])
        mesh(stat, dot, walnut, x + j * 0.337, 0.003, z, false).rotation.x = -PI / 2
    }
    for (const s of [-1, 1]) {
      box(stat, oak, x + s * (W - 0.035), -0.16, -8.25, 0.07, 0.31, 16.5)
      const pipe = new T.CylinderGeometry(0.277, 0.277, 16.6, 24, 1, true, -PI / 2, PI)
      pipe.rotateX(PI / 2)
      const gutter = mesh(stat, pipe, darkTone, x + s * 1.655, 0.012, -8.3, false)
      gutter.material.side = T.DoubleSide
      box(stat, chrome, x + s * 1.396, 0.001, -8.25, 0.03, 0.018, 16.45)
      box(stat, ink, x + s * 2.03, -0.07, -8.24, 0.24, 0.28, 16.47)
      box(stat, jade, x + s * 2.03, 0.066, -8.24, 0.25, 0.052, 16.47)
      box(stat, i === 0 ? mintBar : glowBar, x + s * 1.932, 0.089, -8.23, 0.039, 0.019, 16.42)
      box(stat, chrome, x + s * 2.115, 0.092, -8.24, 0.037, 0.016, 16.47)
      for (let j = 0; j < 15; j++) box(stat, sea, x + s * 2.04, 0.096, -0.55 - j * 1.09, 0.119, 0.006, 0.035)
    }
    box(stat, blue, x, 0.88, -16.9, 4.32, 2.3, 0.46)
    const pad = 0x142332
    for (let j = -6; j <= 6; j++) {
      box(stat, pad, x + j * 0.265, 0.621, -16.65, 0.259, 1.44, 0.06, 0.029)
      box(stat, ink, x + j * 0.265, 0.55, -16.582, 0.158, 0.037, 0.032)
      box(stat, sea, x + j * 0.265, 0.96, -16.591, 0.15, 0.016, 0.04)
    }
    for (const s of [-1, 1]) {
      box(stat, jade, x + s * 1.734, 0.68, -15.87, 0.045, 0.052, 1.63)
      box(stat, chrome, x + s * 1.734, 0.572, -15.87, 0.046, 0.035, 1.63)
      for (let j = -2; j <= 2; j++) {
        box(stat, mintBar, x + s * 1.738, 0.68, -15.89 + j * 0.34, 0.042, 0.038, 0.089)
      }
    }
    box(stat, sea, x, 1.86, -15.91, 4.27, 0.95, 2, 0.09)
    box(stat, ink, x, 1.53, -14.89, 4.2, 0.35, 0.16, 0.07)
    box(stat, coral, x, 1.72, -14.89, 4.16, 0.083, 0.09, 0.027)
    box(stat, glowBar, x, 1.355, -14.99, 3.88, 0.051, 0.16)
    for (const s of [-1, 1]) {
      box(stat, sea, x + s * 1.948, 0.75, -15.86, 0.39, 1.5, 1.98, 0.12)
      box(stat, chrome, x + s * 1.946, 0.725, -14.87, 0.098, 1.45, 0.035)
      for (let j = 0; j < 4; j++)
        box(
          stat,
          i === 0 ? mintBar : glowBar,
          x + s * (0.73 + 0.25 * j),
          1.545,
          -14.805,
          0.17,
          0.064,
          0.026,
          0.012
        )
    }
    const num = canvas(256, 128, (c) => {
      c.font = '105px "Lilita One", sans-serif'
      c.textAlign = 'center'
      c.fillStyle = '#fff5cb'
      c.fillText('0' + (i + 3), 128, 104)
    })
    panel(stat, new T.MeshBasicMaterial({ map: num, transparent: true }), x, 1.54, -14.79, 0.66, 0.327)
    if (i !== 0) for (const point of rack) pinModel(stat).position.set(x + point.x, 0, point.z)
    if (i < 2) hopper(stat, x + pitch / 2)
  }
  box(stat, walnut, 0, 3.59, -15.63, 22, 3.72, 1.18)
  for (let i = 0; i < 87; i++)
    box(stat, i % 3 ? oak : 0xa85030, -10.75 + i * 0.25, 3.79, -14.98, 0.208, 3.32, 0.13)
  for (const s of [-1, 1]) {
    for (const [i, clr] of [coral, butter, milk, jade].entries()) {
      const line = box(stat, clr, 7.09 * s, 3.4 + (1.5 - i) * 0.31, -14.88, 7.94, 0.315, 0.06)
      line.rotation.z = s * 0.235
    }
    const frameX = s * 8.6
    const m = panel(
      stat,
      new T.MeshBasicMaterial({ map: ads[s === -1 ? 0 : 2] }),
      frameX,
      3.63,
      -14.73,
      1.36,
      2.66
    )
    m.rotation.z = -0.055 * s
    box(stat, ink, frameX, 3.63, -14.77, 1.5, 2.81, 0.068).rotation.z = m.rotation.z
    for (let j = 0; j < 5; j++) {
      const o = group(stat, s * (5.1 + 0.51 * j), 4.48 + 0.4 * sin(1.3 * j), -14.68)
      const k = j % 2 ? 0.75 : 1
      oval(o, glowBar, 0, 0, 0, 0.048, 0.26 * k, 0.025)
      oval(o, glowBar, 0, 0, 0, 0.157 * k, 0.042, 0.026)
    }
  }
  for (const [i, c] of [ink, coral, butter, sea].entries()) {
    box(stat, c, 0, 3.68, -14.94 + 0.072 * i, 8.69 - 0.112 * i, 3.96 - 0.106 * i, 0.44, 0.196)
  }
  panel(stat, muralInk, 0, 3.68, -14.49, 8.05, 3.4)
  for (let i = -15; i <= 15; i++) {
    for (const y of [1.856, 5.5]) oval(stat, glowBar, i * 0.27, y, -14.6, 0.042, 0.042, 0.042)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      box(stat, [chrome, coral, glowBar][j], 0, 1.775 + j * 0.034, -14.88, 21.6, 0.035, 0.081)
    panel(stat, syrup, s * 19, 3.4, -7, 47, 20, (-s * PI) / 2)
    box(stat, sea, s * 11.03, 0.56, -4.2, 0.33, 1.2, 25.5)
    box(stat, milk, s * 10.92, 1.15, -4.2, 0.55, 0.1, 25.5)
    for (let j = -5; j <= 2; j++) {
      const z = j * 3.1
      box(stat, blue, s * 11, 3.52, z, 0.38, 4.96, 0.18)
      box(stat, oak, s * 10.74, 3.49, z, 0.13, 4.74, 0.106)
      if (j % 2 === 0) plant(stat, s * 10.12, z)
    }
    for (const y of [1.31, 4.6, 5.52]) box(stat, sea, s * 10.95, y, -4.2, 0.16, 0.113, 25.5)
    box(stat, glowBar, s * 10.68, 5.49, -4.3, 0.12, 0.057, 25.5)
    box(stat, coral, s * 10.85, 0.82, -4.2, 0.38, 0.17, 25.5)
    box(stat, butter, s * 10.85, 0.65, -4.2, 0.38, 0.109, 25.5)
    for (const z of [-10, -4, 2]) {
      box(stat, jade, s * 9.25, 0.37, z, 1.06, 0.74, 2.83, 0.1)
      box(stat, coral, s * 9.66, 0.86, z, 0.34, 0.94, 2.79, 0.117)
      box(stat, milk, s * 9.25, 0.68, z, 1.1, 0.094, 2.85)
    }
  }
  box(stat, 0x243749, 0, 6.18, -3, 24, 0.35, 27)
  for (let j = -5; j <= 2; j++) {
    const z = j * 3.1
    box(stat, walnut, 0, 5.84, z, 22, 0.39, 0.28)
    box(stat, oak, 0, 5.64, z, 22, 0.1, 0.32)
    for (let i = -2; i <= 2; i++) {
      const x = i * pitch
      box(stat, ink, x, 5.958, z + 0.79, 3.95, 0.07, 1.23)
      box(stat, sea, x, 5.92, z + 0.79, 3.8, 0.09, 1.11)
      for (const s of [-1, 1]) box(stat, glowBar, x, 5.85, z + 0.79 + 0.36 * s, 3.26, 0.063, 0.063)
    }
  }
  for (const x of [-6.42, -2.14, 2.14, 6.42])
    for (const z of [-11.6, -5.4, 0.9, 6.1]) {
      const y = 4.04 + 0.27 * cos(z)
      box(stat, blue, x, (6 + y) / 2, z, 0.035, 6 - y, 0.035)
      mesh(stat, new T.CylinderGeometry(0.087, 0.108, 0.22, 16), butter, x, y + 0.29, z)
      mesh(stat, new T.CylinderGeometry(0.14, 0.485, 0.35, 28), x > 0 ? coral : jade, x, y + 0.063, z)
      mesh(stat, new T.CylinderGeometry(0.492, 0.49, 0.052, 28), milk, x, y - 0.114, z)
      oval(stat, glowBar, x, y - 0.128, z, 0.45, 0.075, 0.45)
      glow(scene, x, y - 0.24, z, 1.71, 0.93, 0xffca71, 0.28)
    }
  box(stat, sea, 0, 2, 9, 23, 8, 0.5)
  for (let i = -5; i <= 5; i++)
    panel(stat, new T.MeshBasicMaterial({ map: ads[(i + 6) % 3] }), i * 2, 2.16, 8.71, 1.3, 2.6, PI)
  flatten(stat)
  const mirror = varnish(scene)
  const dust = new Float32Array(230 * 3)
  for (let i = 0; i < dust.length; i += 3) {
    dust[i] = (Math.random() - 0.5) * 19
    dust[i + 1] = Math.random() * 5
    dust[i + 2] = Math.random() * 20 - 15
  }
  const geometry = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dust, 3))
  const air = put(
    scene,
    new T.Points(
      geometry,
      new T.PointsMaterial({
        size: 0.014,
        color: 0xffeda7,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    )
  )
  return { mirror, air }
}
