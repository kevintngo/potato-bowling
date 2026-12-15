import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { scene, render, renderer, resize, loadFailure } from './camera'
import { prefs } from './prefs'
import { buildAlley } from './alley'
import { captain } from './bowler'
import { Match } from './match'
import { ui } from './ui'
import { potato } from './props'
import type { Kind } from './lane'

function icons() {
  const room = new T.Scene()
  const light = new T.DirectionalLight(0xffebc3, 2.16)
  light.position.set(3, 5, 4)
  room.add(light, new T.HemisphereLight(0xfff9dd, 0xffc8b9, 1.62))
  const view = new T.OrthographicCamera(-0.33, 0.33, 0.39, -0.27, 0.01, 4)
  view.position.set(0, 0.26, 2)
  view.lookAt(0, 0, 0)
  renderer.setPixelRatio(1)
  renderer.setSize(240, 240, false)
  renderer.setClearColor(0, 0)
  const out = ([0, 1, 2] as Kind[]).map((i) => {
    const spud = potato(room, i)
    spud.rotation.z = -0.12
    renderer.render(room, view)
    const image = renderer.domElement.toDataURL()
    room.remove(spud)
    return image
  })
  resize()
  return out
}
async function init() {
  const [player] = await Promise.all([captain(scene), R.init(), document.fonts.load('60px "Lilita One"')])
  const alley = await buildAlley(scene)
  const match = new Match(player)
  const updateUI = ui(match, icons())
  let prev = performance.now(),
    resized = false
  window.addEventListener('resize', () => {
    resized = true
  })
  let lost = false
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
    if (!match.modal && !match.open && match.page !== 'finish') match.pause()
    loadFailure('Graphics interrupted. Waiting for the lane to reconnect.')
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false
    document.querySelector('#load')?.remove()
    document.querySelector('#ui')?.removeAttribute('inert')
    resized = true
    resize()
    document.querySelector<HTMLElement>('.dialog button, #start')?.focus()
  })
  function loop(now: number) {
    if (lost || document.hidden || (prefs.light && !resized && now - prev < 31 && now > prev)) {
      requestAnimationFrame(loop)
      return
    }
    const dt = Math.max(0.001, Math.min((now - prev) / 1000, 0.07))
    prev = now
    if (!match.modal) {
      alley.air.visible = !prefs.reduced
      alley.air.position.set(0.24 * Math.sin(match.time * 0.2), 0.13 * Math.sin(match.time * 0.38), 0)
      match.update(dt)
      updateUI()
    }
    if (!match.modal || resized) {
      render()
      resized = false
    }
    requestAnimationFrame(loop)
  }
  loop(prev)
  document.querySelector('#load')?.remove()
}
init().catch((e) => {
  console.error(e)
  loadFailure('Could not load the lane. Check that the game files are available.')
})
