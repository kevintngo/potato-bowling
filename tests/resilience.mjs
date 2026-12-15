import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const url = process.env.GAME_URL || 'http://127.0.0.1:5187/'
try {
  const unavailable = await browser.newPage()
  await unavailable.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
  })
  await unavailable.goto(url)
  await unavailable.locator('#load button').waitFor()
  assert.match(await unavailable.locator('#load').textContent(), /WebGL 2/)
  await unavailable.close()
  console.log('WebGL fallback visible')
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 140)))
  await p.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage unavailable')
      },
    })
    window.AudioContext = undefined
  })
  await p.goto(url)
  await p.locator('#audio').click()
  await p.locator('#settings').click()
  await p.locator('#timing').selectOption('auto')
  await p.locator('#close').click()
  await p.locator('#start').click()
  await p.waitForTimeout(950)
  await p.keyboard.press('Space')
  await p.waitForSelector('#skip')
  await p.locator('#skip').click()
  await p.locator('#bowl').waitFor()
  assert.deepEqual(errors, [])
  console.log('Rolled and returned to the lane without audio or storage')
} finally {
  await browser.close()
}
