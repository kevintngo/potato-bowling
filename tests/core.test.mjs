import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/score.ts'
import { Lane, rack } from '../src/lane.ts'
import R from '@dimforge/rapier3d-compat'
await R.init()
const game = (rolls, n = 10) => {
  const g = new Game(n)
  rolls.forEach((r) => g.roll(r))
  return g
}
test('perfect game and final bonus', () => {
  const perfect = game(Array(12).fill(10))
  assert.equal(perfect.score, 300)
  assert.ok(perfect.complete)
  assert.deepEqual(perfect.symbols(9), ['X', 'X', 'X'])
  assert.throws(() => perfect.roll(1))
})
test('five frame perfect', () => assert.equal(game([10, 10, 10, 10, 10, 10, 10], 5).score, 150))
test('running score credits only deliveries that have landed', () => {
  const g = game([10])
  assert.equal(g.running, 10)
  g.roll(7)
  assert.equal(g.running, 24)
  g.roll(3)
  assert.equal(g.running, 30)
  assert.equal(g.score, 20)
  const spare = game([10, 0], 1)
  assert.equal(spare.roll(10).mark, 'Spare!')
  assert.equal(spare.score, spare.running)
})
test('all spares', () => assert.equal(game(Array(21).fill(5)).score, 150))
test('standard example, marks and pending bonus', () => {
  const g = game([10, 7, 3, 9, 0, 10, 0, 8, 8, 2, 0, 6, 10, 10, 10, 8, 1])
  assert.deepEqual(g.totals, [20, 39, 48, 66, 74, 84, 90, 120, 148, 167])
  assert.deepEqual(g.symbols(1), ['7', '/'])
  assert.deepEqual(game([10, 10, 4]).totals, [24, null, null])
  assert.equal(game([0, 10]).symbols(0)[1], '/')
})
test('final frame rules', () => {
  const g = game([10, 3], 1)
  assert.equal(g.standing, 7)
  assert.throws(() => g.roll(8))
  g.roll(7)
  assert.deepEqual(g.symbols(0), ['X', '3', '/'])
  assert.equal(g.score, 20)
  const spare = game([0, 10, 10], 1)
  assert.deepEqual(spare.symbols(0), ['–', '/', 'X'])
  assert.equal(spare.score, 20)
  assert.ok(game([0, 0], 1).complete)
})
function run(kind, target, standing = rack) {
  const l = new Lane(standing, { kind, origin: { x: 0, y: 0.34, z: 0.22 }, power: 0.92, target })
  const events = []
  for (let n = 0; n < 700 && !l.done; n++) l.step((e) => events.push(e))
  assert.ok(l.done)
  const up = l.survivors()
  l.free()
  return { up, events }
}
test('off-center rolls and spares preserve the actual remaining rack', () => {
  const { up, events } = run(0, 0.52)
  assert.ok(events.includes('pins'))
  assert.ok(up.length > 0 && up.length < 10)
  const left = run(0, up[0].x, up).up
  assert.ok(left.length < up.length)
})
test('gutter, bank shot, and hot yam use different collision rules', () => {
  const miss = run(0, 2.25)
  assert.equal(miss.up.length, 10)
  assert.ok(miss.events.includes('gutter'))
  const bank = run(1, 2.25)
  assert.ok(bank.events.includes('bounce'))
  assert.ok(bank.up.length < 5)
  const yam = run(2, 0.47)
  assert.equal(yam.events.filter((e) => e === 'boom').length, 1)
  assert.ok(yam.up.length < 5)
})

test('invalid deliveries cannot change a frame', () => {
  const g = game([8])
  for (const n of [-1, 3, NaN, 1.25, Infinity]) {
    assert.throws(() => g.roll(n))
    assert.deepEqual(g.frames, [[8]])
  }
})
test('running score matches the resolved total across 1000 seeded games', () => {
  let seed = 125
  for (let i = 0; i < 1000; i++) {
    const g = new Game(i % 2 === 0 ? 5 : 10)
    let rolls = 0
    while (!g.complete) {
      const before = g.running
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const pins = seed % (g.standing + 1)
      g.roll(pins)
      assert.ok(g.running >= before + pins)
      assert.ok(++rolls <= g.length * 2 + 1)
    }
    assert.equal(g.running, g.score)
    assert.ok(g.score <= 30 * g.length)
    assert.ok(g.totals.every((n) => Number.isInteger(n)))
  }
})
