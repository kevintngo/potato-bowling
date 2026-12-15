import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const ten = process.argv.includes('--ten')
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 800))
})
const snap = (name) => p.screenshot({ path: 'test-results/qa-' + name + '.jpg', quality: 96 })
const step = (ms) => p.waitForTimeout(ms)
const state = async (name) => p.locator('#ui.' + name).waitFor({ state: 'attached', timeout: 32000 })
try {
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:5187/')
  await state('titleScreen')
  await step(940)
  await snap('title')
  if (ten) await p.locator('#length').click()
  await p.locator('#start').click()
  for (let i = 0; i < (ten ? 23 : 14); i++) {
    await p.waitForSelector('#ui.ready,#ui.finish', { state: 'attached' })
    if (await p.locator('#ui.finish').count()) break
    await step(820)
    if (!i) await snap('aim')
    if (i === 0 || i === 2) {
      await p.keyboard.press(i ? '2' : '3')
      await p.keyboard.down('d')
      await step(i ? 1600 : 149)
      await p.keyboard.up('d')
    }
    await p.keyboard.down('Space')
    await p.waitForFunction(() => parseFloat(document.querySelector('#cursor')?.style.left) > 82)
    await p.keyboard.up('Space')
    await state('roll')
    if (i === 0 || i === 2) {
      await step(401)
      await snap('throw' + i)
      await step(440)
      await snap('pins' + i)
    }
    await state('result')
    console.log(i, await p.locator('.outcome h1').innerText())
    if (!i) await snap('score')
    if (i < 3 && ['STRIKE!', 'SPARE!'].includes(await p.locator('.outcome h1').innerText())) {
      await state('reaction')
      await step(670)
      await snap('reaction' + i)
    } else {
      await p.keyboard.press('Space')
      await step(80)
      assert.ok(await p.locator('#ui.ready,#ui.finish').count(), 'Skip advances without starting another throw')
    }
  }
  await state('finish')
  await step(430)
  await snap('final')
  const box = await p.locator('.recap').boundingBox()
  assert.ok(
    box.x >= 0 && box.y >= 0 && box.x + box.width <= 1281 && box.y + box.height <= 721,
    'Final scoreboard visible'
  )
  assert.equal(await p.locator('.recap .frame').count(), ten ? 10 : 5)
  console.log('Round', await p.locator('.tally').innerText())
  assert.ok(Number(await p.locator('.tally strong').first().innerText()) > 0)
  await p.locator('#start').click()
  await state('ready')
  assert.equal(await p.locator('.sum b').innerText(), '0')
  assert.deepEqual(errors, [])
  console.log('Full round and retry OK')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
