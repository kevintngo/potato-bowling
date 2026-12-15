import * as T from 'three'
import { prefs } from './prefs'
import { Game } from './score'
import { Lane, rack, STEP, bank, type Kind, type Point, type Pin, type Hit } from './lane'
import { pinModel, potato } from './props'
import { scene, shoot, lens } from './camera'
import { V, smooth, shadow, clamp, blend } from './gfx'
import { captain, type Stance } from './bowler'
import { effects } from './effects'
import { storage, Sound } from './sound'
import type { Mood } from './face'

export type Page = 'title' | 'player' | 'ready' | 'wind' | 'swing' | 'roll' | 'result' | 'reaction' | 'finish'
export const moods: Mood[] = ['smile', 'laugh', 'wink', 'focus', 'oops']
export const sound = new Sound()
const spuds = ([0, 1, 2] as Kind[]).map((i) => potato(scene, i))
const pins = rack.map(() => ({ mesh: pinModel(scene), shadow: shadow(scene, 0.59, 0.51, 0.89) }))
const underneath = shadow(scene, 0.84, 0.68, 0.78)
const fx = effects(scene)
type Model = Awaited<ReturnType<typeof captain>>
export class Match {
  player: Model
  page: Page = 'title'
  game = new Game(5)
  delivery = { frame: 1, ball: 1 }
  length = storage.read('length') === '10' ? 10 : 5
  manual = storage.read('manual') === '1'
  kind: Kind = 0
  stock = [Infinity, 0, 0]
  modal: '' | 'instructions' | 'pause' | 'settings' | 'score' | 'restart' | 'quit' = ''
  keys = new Set<string>()
  aim = 0
  meter = 0
  offset = 0
  time = 1
  elapsed = 0
  label = ''
  sub = ''
  best = 0
  face = 0
  ink = true
  glasses = true
  spin = 0
  stance = { power: 0, crouch: 0, balance: 0, trail: 0 }
  get targetHint() {
    const x = this.kind === 1 ? bank(this.aim) : this.aim
    const nearest = this.standing.reduce((a, b) => (Math.abs(a.x - x) <= Math.abs(b.x - x) ? a : b))
    return (
      (Math.abs(x) < 0.02 ? 'Center' : Math.round(Math.abs(x) * 100) + (x < 0 ? ' left' : ' right')) +
      (Math.abs(x) > 1.16
        ? ' · Gutter'
        : Math.abs(nearest.x - x) > 0.375
          ? ' · Wide'
          : ' · Pin ' + (nearest.id + 1))
    )
  }
  get remaining() {
    if (this.standing.length === 10) return 'all ten'
    return this.standing
      .map(
        (p) =>
          'Pin ' +
          (p.id + 1) +
          (Math.abs(p.x) < 0.02
            ? ' center'
            : ' ' + Math.round(Math.abs(p.x) * 100) + (p.x < 0 ? ' left' : ' right'))
      )
      .join(', ')
  }
  get inZone() {
    return this.meter >= 0.79 && this.meter <= 0.96
  }
  private releaseRotation = new T.Quaternion()
  private standing: Pin[] = rack
  private sim?: Lane
  private fixed = 0
  private timeScale = 1
  private down = 0
  private sweet = false
  private won = false
  private count = 0
  private falling = false
  onChange = () => {}
  constructor(player: Model) {
    this.player = player
    this.resetPins()
  }
  get ball() {
    return spuds[this.kind]
  }
  get waiting() {
    return this.page === 'ready' || this.page === 'wind'
  }
  get open() {
    return this.page === 'title' || this.page === 'player'
  }
  get recordKey() {
    return this.length + (this.manual ? 'manual' : 'arcade')
  }
  private change(p: Page) {
    this.elapsed = 0
    this.page = p
    this.onChange()
  }
  private resetPins() {
    for (const p of pins) p.mesh.visible = p.shadow.visible = false
    for (const { id, x, z } of this.standing) {
      const p = pins[id]
      p.mesh.visible = p.shadow.visible = true
      p.mesh.position.set(x, 0, z)
      p.mesh.quaternion.identity()
      p.shadow.position.set(x, 0.009, z)
    }
  }
  private dispose() {
    this.sim?.free()
    this.sim = undefined
    this.keys.clear()
    this.modal = ''
    this.aim = this.meter = this.offset = this.fixed = this.count = this.down = 0
    this.standing = rack
    this.resetPins()
    this.timeScale = 1
    this.kind = 0
    this.stance = { power: 0, crouch: 0, balance: 0, trail: 0 }
    this.spin = this.face = 0
    lens.shake = lens.flash = 0
    this.label = ''
    this.sub = ''
    this.won = this.sweet = false
    fx.clear()
    sound.stop()
  }
  home() {
    this.dispose()
    if (sound.ctx?.state === 'suspended') void sound.ctx.resume()
    this.change('title')
  }
  inspect() {
    this.change('player')
  }
  start() {
    this.dispose()
    this.game = new Game(this.length)
    const saved = Number(storage.read(this.recordKey))
    this.best = Number.isInteger(saved) && saved > 0 && saved <= this.length * 30 ? saved : 0
    this.stock = [Infinity, Math.ceil(this.length * 0.4), Math.ceil(this.length * 0.2)]
    sound.start()
    sound.chime([392, 493, 659])
    this.change('ready')
  }
  pause(show?: 'instructions' | 'settings' | 'score' | 'restart' | 'quit') {
    this.keys.clear()
    if (this.page === 'wind') {
      this.page = 'ready'
      this.meter = 0
    }
    if (show) this.modal = show
    else if (this.modal === 'score') this.modal = ''
    else if (this.modal && this.modal !== 'pause')
      this.modal = this.open || this.page === 'finish' ? '' : 'pause'
    else if (this.modal) this.modal = ''
    else if (this.page === 'player') {
      this.home()
      return
    } else if (!this.open && this.page !== 'finish') this.modal = 'pause'
    if (sound.ctx) {
      if (this.modal === 'pause' || (!this.open && this.modal)) void sound.ctx.suspend()
      else void sound.ctx.resume()
    }
    this.onChange()
  }
  select(k: Kind) {
    if (this.page !== 'ready' || !this.stock[k] || this.modal) return
    this.kind = k
    this.aim = 0
    sound.chime([422 + k * 115])
    this.onChange()
  }
  move(amount: number) {
    if (this.waiting && !this.modal)
      this.aim = clamp(this.aim + amount, this.kind === 1 ? -2.96 : -1.85, this.kind === 1 ? 2.96 : 1.85)
  }
  wind() {
    if (this.page !== 'ready' || this.modal) return
    this.falling = false
    sound.start()
    sound.chime([330], 0.035)
    this.change('wind')
  }
  cancel() {
    if (this.page === 'wind') {
      this.meter = 0
      this.change('ready')
    }
  }
  release() {
    if (this.page !== 'wind' || this.modal) return
    const { balance, crouch, trail } = this.stance
    const lean = this.manual ? 0.81 * (1 - balance) - 0.57 * (1 - crouch) + 0.63 * (1 - trail) : 0
    this.sweet =
      this.meter >= 0.79 &&
      this.meter <= 0.96 &&
      Math.abs(lean) < 0.12 &&
      (!this.manual || Math.min(balance, crouch, trail) > 0.79)
    const miss = Math.max(0, 0.79 - this.meter)
    const hook = this.meter > 0.96 ? (this.meter - 0.96) * 10 : miss * (this.falling ? 1 : -1) * 1.46
    this.offset = hook + lean
    sound.play('swing', 0.38, 0.92 + 0.25 * this.meter)
    this.change('swing')
  }
  private launch() {
    this.fixed = 0
    this.timeScale = 1
    this.delivery = { frame: this.game.index + 1, ball: this.game.current.length + 1 }
    this.stock[this.kind]--
    const origin = this.ball.position.clone()
    this.releaseRotation.copy(this.ball.quaternion)
    this.sim = new Lane(this.standing, {
      kind: this.kind,
      power: this.meter,
      target: this.aim + this.offset,
      origin,
    })
    sound.play('roll', 0.55, 0.87 + this.meter * 0.27)
    this.change('roll')
  }
  private impact = (event: Hit, p: Point) => {
    switch (event) {
      case 'floor':
        sound.play('thump', 0.83)
        break
      case 'bounce':
        sound.play('spring', 0.63)
        if (!lens.low && !prefs.quiet) fx.pop(p)
        break
      case 'gutter':
        sound.chime([231, 147])
        break
      case 'pins':
        sound.stop()
        sound.play('crash', 0.75, 0.95 + Math.random() * 0.12)
        this.timeScale = lens.low ? 1 : 0.38
        lens.shake = 0.61
        if (this.kind !== 2 && !lens.low && !prefs.quiet) fx.pop(p)
        break
      case 'boom':
        sound.play('pop', 3.25)
        if (!lens.low && !prefs.quiet) fx.pop(p, true)
        lens.shake = 1.1
        lens.flash = 0.54
        break
    }
  }
  private result() {
    const sim = this.sim!
    const remaining = sim.survivors()
    const n = (this.down = this.standing.length - remaining.length)
    const { mark, refill } = this.game.roll(n)
    this.standing = refill ? rack : remaining
    this.label = mark || (sim.gutter ? 'Gutter!' : n === 0 ? 'Miss!' : n + ' pin' + (n === 1 ? '' : 's'))
    this.sub = this.game.complete ? 'Final roll' : mark ? 'Rack cleared' : remaining.length + ' standing'
    this.won = !!mark
    if (this.won) {
      sound.play('cheer', 0.45)
      sound.chime(mark === 'Strike!' ? [392, 523, 659, 784, 1047] : [392, 523, 659])
      if (!lens.low && !prefs.quiet) fx.confetti(-14.53)
    } else sound.chime(n > 0 ? [392, 523] : [293, 247, 185])
    sound.stop()
    sim.free()
    this.sim = undefined
    if (this.game.complete && this.game.score > this.best) storage.save(this.recordKey, String(this.game.score))
    this.change('result')
  }
  next() {
    if ((this.page !== 'reaction' && this.page !== 'result') || this.modal) return
    this.keys.clear()
    this.fixed = this.meter = this.aim = this.offset = this.count = 0
    this.kind = 0
    this.stance = { power: 0, crouch: 0, balance: 0, trail: 0 }
    if (this.game.complete) {
      this.change('finish')
      return
    }
    this.resetPins()
    this.change('ready')
  }
  update(dt: number) {
    if (this.modal) return
    this.elapsed += dt
    this.time += dt
    const held = (c: string) => Number(this.keys.has(c))
    const t = lens.low ? 1 : this.time,
      age = this.elapsed
    if (this.waiting) {
      this.move(
        (held('KeyD') + held('ArrowRight') - held('KeyA') - held('ArrowLeft')) *
          dt *
          (held('ShiftLeft') || held('ShiftRight') ? 0.38 : 1.24)
      )
      const wasInZone = this.inZone
      const m = (age / (prefs.timing === 'slow' ? 2.45 : 0.98)) % 2
      this.falling = m > 1
      this.meter = this.page === 'wind' ? Math.min(m, 2 - m) : 0
      const assisted = prefs.timing === 'auto' && this.meter >= 0.875
      if (assisted) this.meter = 0.875
      if (prefs.cue && !wasInZone && this.inZone) sound.chime([880], 0.095)
      const auto = smooth(this.meter * 1.62)
      const k = 1 - Math.exp(-dt * 11)
      this.stance.power = blend(this.stance.power, this.meter, k)
      this.stance.crouch = blend(this.stance.crouch, this.manual ? held('KeyW') : auto, k)
      this.stance.balance = blend(this.stance.balance, this.manual ? held('KeyQ') : auto, k)
      this.stance.trail = blend(this.stance.trail, this.manual ? held('KeyO') : auto, k)
      if (assisted) this.release()
    }
    const ball = this.ball
    const active = this.page === 'roll'
    const end = this.page === 'result' || this.page === 'reaction' || this.page === 'finish'
    const react = this.page === 'reaction' || this.page === 'finish'
    const cover = this.open
    const step = this.page === 'swing' ? clamp(this.elapsed / 0.36) : active || end ? 1 : 0
    const stance: Stance = {
      ...this.stance,
      reactionAge: lens.low || this.page === 'finish' ? 1.4 : this.elapsed,
      t,
      pose: cover ? 'cover' : react ? 'reaction' : active || end ? 'roll' : 'approach',
      aim: this.aim,
      swing: step,
      follow: active ? 1 - Math.pow(1 - clamp(age / 0.36), 2) : end ? 1 : 0,
      won: this.won,
      missed: this.down === 0,
      raw: !this.ink,
      face: this.page === 'player' ? moods[this.face] : undefined,
      specs: this.glasses,
      spin: this.spin,
    }
    this.player.solve(stance, ball)
    for (const b of spuds) b.visible = b === ball && !end
    if (this.page === 'swing' && step === 1) this.launch()
    const sim = this.sim
    if (sim) {
      this.timeScale = blend(this.timeScale, 1, 1 - Math.exp(-dt * 3.26))
      this.fixed += dt * this.timeScale
      while (this.fixed >= STEP && !sim.done) {
        sim.step(this.impact)
        this.fixed -= STEP
      }
      ball.position.copy(sim.ball.translation())
      ball.quaternion.copy(sim.ball.rotation()).multiply(this.releaseRotation)
      if (this.kind === 2 && sim.hit) ball.visible = false
      for (const [id, b] of sim.pins) {
        const { mesh, shadow } = pins[id]
        mesh.position.copy(b.translation())
        mesh.quaternion.copy(b.rotation())
        const center = V(0, 0.2, 0).applyQuaternion(mesh.quaternion).add(mesh.position)
        shadow.position.set(center.x, 0.009, center.z)
        shadow.visible = Math.abs(center.x) < 1.38
      }
      if (sim.done) this.result()
    }
    underneath.visible = ball.visible && Math.abs(ball.position.x) < 1.38
    underneath.position.set(ball.position.x, 0.011, ball.position.z)
    ;(underneath.material as T.MeshBasicMaterial).opacity = clamp(0.97 - ball.position.y * 0.57, 0.18, 0.88)
    if (lens.low || prefs.quiet) fx.clear()
    fx.tick(
      t,
      dt,
      this.aim,
      this.kind,
      ball.position,
      this.waiting,
      !lens.low && !prefs.quiet && !!sim && !sim.hit && !sim.gutter
    )
    if (active && !sim?.hit) this.count = clamp(-ball.position.z / 14)
    shoot(
      t,
      dt,
      stance.pose === 'roll' && this.count < 0.018 ? 'approach' : stance.pose,
      this.aim,
      this.meter,
      ball.position,
      this.won
    )
    if (this.page === 'result' && !active && age > 0.99) {
      if (!lens.low && (this.won || !this.down || this.game.complete)) {
        this.change('reaction')
        if (this.won && !prefs.quiet) fx.confetti(1.22)
      } else if (!prefs.wait) this.next()
    }
    if (!prefs.wait && this.page === 'reaction' && age > 1.62) this.next()
  }
  feedback() {
    return this.sweet
      ? 'Sweet spot!'
      : this.offset > 0.13
        ? 'Pulled right'
        : this.offset < -0.13
          ? 'Pulled left'
          : this.meter < 0.39
            ? 'Soft roll'
            : 'Clean release'
  }
}
