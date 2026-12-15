export class Game {
  frames: number[][] = [[]]
  length: number
  complete = false
  constructor(length = 10) {
    if (!Number.isInteger(length) || length < 1) throw Error('Invalid frame count')
    this.length = length
  }
  get index() {
    return this.frames.length - 1
  }
  get current() {
    return this.frames[this.index]
  }
  get standing() {
    const [a, b] = this.current
    if (a === undefined) return 10
    if (b === undefined) return a === 10 ? 10 : 10 - a
    if (a === 10 && b < 10) return 10 - b
    return 10
  }
  roll(pins: number) {
    const rack = this.standing
    if (this.complete || !Number.isInteger(pins) || pins < 0 || pins > rack) throw Error('Invalid pin count')
    this.current.push(pins)
    const mark = pins === rack ? (this.symbols(this.index).at(-1) === 'X' ? 'Strike!' : 'Spare!') : ''
    const [a, b, c] = this.current
    if (this.index < this.length - 1) {
      if (a === 10 || b !== undefined) this.frames.push([])
    } else if (c !== undefined || (b !== undefined && a + b < 10)) this.complete = true
    return { mark, refill: !this.complete && (this.current.length === 0 || pins === rack) }
  }
  get totals() {
    let total = 0
    return this.frames.map(([a, b, c], i) => {
      const [next, after] = this.frames.slice(i + 1).flat()
      if (i === this.length - 1) return this.complete ? (total += a + b + (c ?? 0)) : null
      if (a === 10) return after === undefined ? null : (total += 10 + next + after)
      if (b === undefined) return null
      if (a + b === 10) return next === undefined ? null : (total += 10 + next)
      return (total += a + b)
    })
  }
  get score() {
    return this.totals.findLast((t) => t !== null) ?? 0
  }
  get running() {
    let sum = 0
    this.frames.forEach((row, i) => {
      sum += row.reduce((a, b) => a + b, 0)
      if (i === this.length - 1) return
      const extra = row[0] === 10 ? 2 : row[0] + row[1] === 10 ? 1 : 0
      sum += this.frames
        .slice(i + 1)
        .flat()
        .slice(0, extra)
        .reduce((a, b) => a + b, 0)
    })
    return sum
  }
  symbols(i: number) {
    const row = this.frames[i] || []
    return row.map((v, j) => {
      const full = j === 0 || (j === 1 ? row[0] === 10 : row[0] < 10 || row[1] === 10)
      return !full && v + row[j - 1] === 10 ? '/' : v === 10 ? 'X' : v === 0 ? '–' : String(v)
    })
  }
}
