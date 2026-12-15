import { asset } from './gfx'
const files = ['crash', 'thump', 'swing', 'roll', 'spring', 'pop', 'cheer', 'sunset'] as const
type Sample = (typeof files)[number]
export const storage = {
  read(key: string) {
    try {
      return localStorage.getItem('spud-v1-' + key) ?? ''
    } catch {
      return ''
    }
  },
  save(key: string, value: string) {
    try {
      localStorage.setItem('spud-v1-' + key, value)
    } catch {}
  },
}
function level(key: string, fallback: number) {
  const raw = storage.read(key),
    n = Number(raw)
  return raw.trim() && Number.isFinite(n) && n >= 0 && n <= 1 ? n : fallback
}
export class Sound {
  ctx?: AudioContext
  master?: GainNode
  private buffers = new Map<Sample, AudioBuffer>()
  private track?: AudioBufferSourceNode
  private music?: GainNode
  private rolling?: AudioBufferSourceNode
  muted = storage.read('mute') === '1'
  volume = level('volume', 0.34)
  effects = level('effects', 0.85)
  private fx?: GainNode
  setEffects(v: number) {
    this.effects = v
    this.fx?.gain.setTargetAtTime(v, this.ctx!.currentTime, 0.025)
    storage.save('effects', String(v))
  }
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    let context: AudioContext
    try {
      context = this.ctx = new AudioContext()
    } catch {
      return
    }
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 6
    this.master = context.createGain()
    this.master.gain.value = this.muted ? 0 : 0.85
    this.fx = context.createGain()
    this.fx.gain.value = this.effects
    this.fx.connect(this.master)
    this.master.connect(limiter).connect(context.destination)
    for (const name of files) {
      void fetch(asset('audio/' + name + '.mp3'))
        .then((r) => r.arrayBuffer())
        .then((data) => context.decodeAudioData(data))
        .then((buf) => {
          this.buffers.set(name, buf)
          if (name === 'sunset' && !this.track) {
            this.track = context.createBufferSource()
            this.track.buffer = buf
            this.track.loop = true
            this.music = context.createGain()
            this.music.gain.value = this.volume * 0.4
            this.track.connect(this.music).connect(this.master!)
            this.track.start()
          }
        })
        .catch(() => console.warn('Audio unavailable for ' + name))
    }
    void context.resume()
  }
  toggle() {
    this.muted = !this.muted
    this.master?.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx!.currentTime, 0.02)
    storage.save('mute', this.muted ? '1' : '0')
  }
  mix(v: number) {
    this.volume = v
    this.music?.gain.setTargetAtTime(v * 0.4, this.ctx!.currentTime, 0.035)
    storage.save('volume', String(v))
  }
  play(id: Sample, volume = 0.75, rate = 1) {
    const a = this.ctx,
      buf = this.buffers.get(id)
    if (!a || !buf) return
    const b = a.createBufferSource(),
      gain = a.createGain()
    b.buffer = buf
    b.playbackRate.value = rate
    gain.gain.value = volume
    if (id === 'roll') {
      this.stop()
      this.rolling = b
      b.loop = true
    }
    b.connect(gain).connect(this.fx!)
    b.start(0, id === 'crash' ? 0.279 : 0)
  }
  stop() {
    this.rolling?.stop()
    this.rolling = undefined
  }
  chime(notes = [600], gain = 0.065) {
    const a = this.ctx
    if (!a) return
    notes.forEach((n, i) => {
      const o = a.createOscillator(),
        v = a.createGain(),
        at = a.currentTime + i * 0.079
      o.type = 'triangle'
      o.frequency.setValueAtTime(n * 0.86, at)
      o.frequency.exponentialRampToValueAtTime(n, at + 0.021)
      v.gain.setValueAtTime(0, at)
      v.gain.linearRampToValueAtTime(gain, at + 0.008)
      v.gain.exponentialRampToValueAtTime(0.0001, at + 0.26)
      o.connect(v).connect(this.fx!)
      o.start(at)
      o.stop(at + 0.29)
    })
  }
}
