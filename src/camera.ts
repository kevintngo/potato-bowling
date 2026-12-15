import { prefs } from './prefs'
import * as T from 'three'
import { clamp, blend, sin, smooth, V } from './gfx'

export const scene = new T.Scene()
export const camera = new T.PerspectiveCamera(42, 16 / 9, 0.16, 85)
export function loadFailure(message: string) {
  let load = document.querySelector<HTMLElement>('#load')
  if (!load) {
    load = document.createElement('div')
    load.id = 'load'
    document.body.append(load)
  }
  load.setAttribute('role', 'alert')
  const text = document.createElement('p')
  text.textContent = message
  const retry = document.createElement('button')
  retry.textContent = 'Reload lane'
  retry.onclick = () => location.reload()
  load.replaceChildren(text, retry)
  document.querySelector('#ui')?.setAttribute('inert', '')
  retry.focus()
}
function createRenderer() {
  try {
    return new T.WebGLRenderer({ alpha: true, powerPreference: 'high-performance' })
  } catch (e) {
    loadFailure('WebGL 2 is unavailable. Check hardware acceleration or try another browser.')
    throw e
  }
}
export const renderer = createRenderer()
renderer.domElement.id = 'game'
renderer.domElement.setAttribute('aria-hidden', 'true')
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const hi = renderer.extensions.has('EXT_color_buffer_float')
const type = hi ? T.HalfFloatType : T.UnsignedByteType
const mobile = matchMedia('(pointer:coarse)').matches
const rt = new T.WebGLRenderTarget(16, 16, { samples: mobile ? 0 : 4, type })
rt.depthTexture = new T.DepthTexture(16, 16)
const postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const small = new T.WebGLRenderTarget(16, 16, { type, depthBuffer: false })
const occlusion = new T.WebGLRenderTarget(16, 16, { type, depthBuffer: false })
const uniforms = {
  ao: { value: occlusion.texture },
  tanHalf: { value: new T.Vector2() },
  image: { value: rt.texture },
  depth: { value: rt.depthTexture },
  blur: { value: small.texture },
  pixel: { value: new T.Vector2() },
  focus: { value: 0 },
  plane: { value: 3.2 },
  splash: { value: 0 },
}
const head = `
  varying vec2 coord;
  uniform highp sampler2D image,depth,blur,ao;
  uniform vec2 pixel,tanHalf;
  float eyeDepth(vec2 p){
    float z=texture2D(depth,p).r;
    return .16*85./(85.-z*(85.-.16));
  }
  uniform float focus,plane,splash;
`
const plane = new T.PlaneGeometry(2, 2)
function pass(fragment: string) {
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: head + fragment,
  })
  return new T.Mesh(plane, material)
}
const shade = pass(`
vec3 positionAt(vec2 uv){
  uv = (floor(uv / pixel + .085)+.5)*pixel;
  return vec3((2.*uv-1.)*tanHalf,-1.)*eyeDepth(uv);
}
void main(){
  vec2 here=(floor(coord/pixel+.12)+.5)*pixel;
  vec3 p=positionAt(here);
  vec3 dx=vec3(pixel.x,0.,0.),dy=vec3(0.,pixel.y,0.);
  vec3 right=positionAt(here+dx.xy)-p,left=p-positionAt(here-dx.xy);
  vec3 top=positionAt(here+dy.xy)-p,bottom=p-positionAt(here-dy.xy);
  vec3 nor=normalize(cross(abs(right.z)<abs(left.z)?right:left,abs(top.z)<abs(bottom.z)?top:bottom));
  float phi=fract(43.758*fract(dot(gl_FragCoord.xy,vec2(.0561,.00378))))*6.28;
  float occ=0.;
  const int taps=14;
  for(int i=0;i<taps;i++){
    float f=(float(i)+.6)/float(taps);
    float radius=.013+.39*f*f;
    vec2 v=vec2(cos(phi),sin(phi))*radius;
    vec3 dir=positionAt(here+v/(-2.*p.z*tanHalf))-p;
    float d=length(dir);
    float q=max(0.,dot(dir,nor)/max(d,.0001)-.076);
    occ+=q*(1.-smoothstep(.075,.51,d));
    phi+=2.4;
  }
  gl_FragColor=vec4(max(.36,1.-occ*(2.05/float(taps))),min(1.,-p.z/35.),0.,1.);
}`)
const low = pass(`
void main(){
  vec3 c=vec3(0.);
  for(int i=0;i<12;i++){
    float a=float(i)*2.39996;
    vec2 v=vec2(cos(a),sin(a))*sqrt(float(i)+.4);
    c+=texture2D(image,coord+v*pixel*2.).rgb;
  }
  gl_FragColor=vec4(c/12.,1.);
}`)
const display = pass(`
void main(){
  vec3 col=texture2D(image,coord).rgb;
  float d=eyeDepth(coord);
  vec2 total=vec2(0.);
  for(int j=-1;j<=1;j++){
    for(int i=-1;i<=1;i++){
      vec2 s=texture2D(ao,coord+vec2(float(i),float(j))*pixel*1.75).rg;
      float w=1./(1.+abs(d-35.*s.g)*55./(d+.15));
      total+=vec2(s.r,1.)*w;
    }
  }
  float contact=clamp(total.x/max(total.y,.00001),.39,1.);
  col*=vec3(contact,contact,mix(contact,1.,.14));
  vec3 a=texture2D(blur,coord).rgb;
  vec3 b=(texture2D(blur,coord+pixel*vec2(8.,8.)).rgb+
          texture2D(blur,coord+pixel*vec2(-8.,8.)).rgb+
          texture2D(blur,coord+pixel*vec2(-8.,-8.)).rgb+
          texture2D(blur,coord+pixel*vec2(8.,-8.)).rgb)*.25;
  col=mix(col,mix(a,b,.42),focus*smoothstep(plane+1.,plane+6.,d)*.94);
  col+=.12*max(vec3(0.),b-.78)+.1*max(vec3(0.),a-.8);
  float l=dot(col,vec3(.299,.587,.114));
  col=mix(vec3(l),col,1.085);
  col=max(col,0.);
  col=mix(col,(.76+max(vec3(0.),col-.76)/(1.+3.9*max(vec3(0.),col-.76))),step(vec3(.76),col));
  vec2 uv=coord-.5;
  col*=1.-dot(uv,uv)*.44;
  col=col*vec3(1.01,1.,.988)+vec3(.004,.003,.009);
  col+=splash*vec3(.6,.37,.17);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`)
let pixels = 1
export function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  pixels = Math.min(
    devicePixelRatio,
    Math.sqrt((prefs.light ? 650000 : mobile ? 1280000 : 2450000) / (innerWidth * innerHeight)),
    2
  )
  renderer.setPixelRatio(pixels)
  renderer.setSize(innerWidth, innerHeight, false)
  const w = Math.floor(innerWidth * pixels),
    h = Math.floor(innerHeight * pixels)
  rt.setSize(w, h)
  occlusion.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
  small.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
  uniforms.pixel.value.set(1 / w, 1 / h)
}
resize()
addEventListener('resize', resize)
export function render() {
  renderer.setRenderTarget(rt)
  renderer.render(scene, camera)
  const f = Math.tan((camera.fov * Math.PI) / 360)
  uniforms.tanHalf.value.set(f * camera.aspect, f)
  renderer.setRenderTarget(occlusion)
  renderer.render(shade, postCam)
  renderer.setRenderTarget(small)
  renderer.render(low, postCam)
  renderer.setRenderTarget(null)
  renderer.render(display, postCam)
}
const aim = V(),
  next = V(),
  nextAim = V()
let first = true,
  previous = ''
export const lens = {
  shake: 0,
  flash: 0,
  get low() {
    return prefs.reduced
  },
}
export function shoot(
  t: number,
  dt: number,
  pose: 'cover' | 'approach' | 'roll' | 'reaction',
  target: number,
  wind: number,
  ball: T.Vector3,
  won: boolean
) {
  const a = camera.aspect,
    tall = a <= 1.02,
    match = pose === 'cover',
    rest = pose === 'reaction'
  let fov = 42,
    v = 8
  if (lens.low) {
    t = 0
    target = 0
    wind = 0
  }
  if (match) {
    const shift = sin(0.45 * t) * 0.14 * (lens.low ? 0 : 1)
    fov = tall ? 47 : Math.max(33, 42 - 6 * a)
    const z = tall ? Math.max(5.66, 1.5 + 2.44 / a) : 4.83
    next.set(-1.74 + shift, 1.14 + 0.028 * sin(0.89 * t), z)
    nextAim.set(tall ? -0.12 : -Math.min(1.44, 0.57 * a), tall ? 0.175 : 0.87, 1.48)
    if (tall) next.x = -0.92
    uniforms.plane.value = z - 1.2
    v = 6
  } else if (rest) {
    next.set(0.89, 1.21, tall ? 4.44 : 4.19)
    nextAim.set(tall ? -0.34 : -0.91, won ? 0.948 : 0.91, 1.1)
    fov = tall ? 49 : 37
    v = 12
    uniforms.plane.value = 3.3
  } else if (lens.low && pose === 'roll' && ball.z < -6) {
    next.set(0, tall ? 2.75 : 1.8, tall ? -9.55 : -10.5)
    nextAim.set(0, 0.28, -14.82)
    fov = tall ? 57 : 37
  } else if (!lens.low && pose === 'roll') {
    const moving = clamp(-ball.z / 12)
    const near = smooth((-ball.z - 7) / 5)
    const bias = clamp(ball.x, -1.3, 1.3)
    next.set(
      blend(0.34 + bias * 0.55, 0.46, near),
      blend(1.13, tall ? 2.5 : 1.68, near),
      Math.max(-10.93, ball.z + 3.59)
    )
    nextAim.set(bias * 0.73 * (1 - near), 0.38 + near * 0.04, Math.min(-4, Math.max(-14.92, ball.z - 2.1)))
    fov = (tall ? 55 : 39) - moving * 5
    v = 16
  } else {
    next.set(0.26 + target * 0.13, 1.96 - 0.1 * wind, tall ? 6.16 : 5.33 - 0.24 * wind)
    nextAim.set(tall ? -0.013 + target * 0.115 : 0.126 + target * 0.23, tall ? 0.695 : 0.517, -2.64)
    fov = tall ? 49 : a > 1.96 ? 42 : 39
    v = 7
  }
  const cut = (previous === 'roll' && pose !== 'roll') || (previous === 'reaction' && pose !== 'reaction')
  const speed = first || lens.low || cut ? 1 : 1 - Math.exp(-dt * v)
  previous = pose
  first = false
  camera.position.lerp(next, speed)
  aim.lerp(nextAim, speed)
  camera.fov = blend(camera.fov, fov, speed)
  camera.lookAt(aim)
  if (!lens.low && !prefs.quiet) {
    camera.rotateZ(sin(t * 84) * lens.shake * 0.016)
    camera.rotateX(sin(t * 77) * lens.shake * 0.026)
  }
  camera.updateProjectionMatrix()
  uniforms.focus.value = blend(
    uniforms.focus.value,
    match || rest ? 1 : 0.04,
    lens.low ? 1 : 1 - Math.exp(-dt * 10)
  )
  uniforms.splash.value = lens.low || prefs.quiet ? 0 : lens.flash
  lens.shake *= Math.exp(-dt * 10)
  lens.flash *= Math.exp(-dt * 15)
}
