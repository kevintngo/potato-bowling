import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
const mobile = process.argv.includes('--mobile')
const p = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1376, height: 822 },
  hasTouch: mobile,
  isMobile: mobile,
})
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 700))
})
const snap = async (name) =>
  p.screenshot({ path: 'test-results/' + (mobile ? 'm-' : '') + name + '.jpg', quality: 97 })
const step = (ms) => p.waitForTimeout(ms)
const byId = (id) => p.locator('#' + id)
const click = (id) => (mobile ? byId(id).tap() : byId(id).click())
const state = async (name) => p.locator('#ui.' + name).waitFor({ state: 'attached', timeout: 26000 })
try {
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:5187/')
  await byId('load').waitFor({ state: 'detached' })
  await step(800)
  await snap('title')
  await click('player')
  await click('next')
  await step(450)
  await snap('laugh')
  await click('held')
  await click('held')
  await step(390)
  await snap('yam')
  await click('paint')
  await click('specs')
  await step(450)
  await snap('raw')
  await click('home')
  await click('instructions')
  await step(250)
  await snap('instructions')
  await click('close')
  if (mobile) {
    await click('mode')
    await click('length')
  }
  await click('start')
  await state('ready')
  await step(1600)
  await snap('aim')
  await click('pause')
  await step(330)
  await snap('pause')
  await click('resume')
  await click('pick2')
  if (mobile) for (const k of ['KeyQ', 'KeyW', 'KeyO']) await click(k)
  if (!mobile) await p.keyboard.press('ArrowRight')
  if (mobile) {
    const loc = await byId('bowl').boundingBox()
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: loc.x + 10, y: loc.y + 20 }],
    })
    await state('wind')
    await step(660)
    await snap('wind')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await p.keyboard.down('Space')
    await state('wind')
    await step(550)
    await snap('wind')
    await p.waitForFunction(() => parseFloat(document.querySelector('#cursor').style.left) > 78)
    await p.keyboard.up('Space')
  }
  await state('roll')
  await step(500)
  await snap('roll')
  await state('result')
  console.log('Shot', await p.locator('.outcome').innerText())
  await snap('result')
  await state('ready')
  assert.equal((await p.locator('.frame i').first().innerText()) !== '', true)
  await snap('again')
  if (!mobile) {
    await click('pause')
    await click('home')
    await click('confirm')
    await click('mode')
    await click('length')
    await click('start')
    for (const k of ['q', 'w', 'o', 'p']) await p.keyboard.down(k)
    await p.waitForFunction(() => parseFloat(document.querySelector('#cursor').style.left) > 79)
    await snap('limbs')
    for (const k of ['p', 'o', 'w', 'q']) await p.keyboard.up(k)
    await state('roll')
    await state('result')
    console.log('Free limbs', await p.locator('.outcome').innerText())
    await snap('manual-result')
  }
  assert.deepEqual(errors, [])
  console.log('Pass')
} finally {
  if (errors.length) console.warn(errors)
  await browser.close()
}
