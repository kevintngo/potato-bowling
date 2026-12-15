import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const p = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
const key = (k) => p.keyboard.press(k)
const focus = () => p.evaluate(() => document.activeElement.id)
const by = (id) => p.locator('#' + id)
const snap = async (n) => {
  await p.waitForTimeout(190)
  await p.screenshot({ path: 'test-results/access-' + n + '.jpg', quality: 95 })
}
const errors = []
p.on('pageerror', (e) => errors.push(e.message.slice(0, 180)))
const findings = []
async function scan(screen) {
  const issues = await p.evaluate(async () => {
    const report = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })
    return report.violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' ')).slice(0, 4)])
  })
  console.log(screen, issues)
  findings.push(...issues)
}
async function visibleControls(name) {
  const blocked = await p.evaluate(() =>
    Array.from(document.querySelectorAll('#view button:not(:disabled)'))
      .filter((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        return (
          x < 0 ||
          y < 0 ||
          x + width > innerWidth + 1 ||
          y + height > innerHeight + 1 ||
          !el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        )
      })
      .map((el) => el.id)
  )
  if (blocked.length) errors.push([name, blocked])
}
try {
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:5187/')
  await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  await by('start').waitFor()
  await scan('title')
  await key('Tab')
  assert.equal(await focus(), 'start')
  for (let i = 0; i < 8 && (await focus()) !== 'settings'; i++) await key('Tab')
  assert.equal(await focus(), 'settings')
  await key('Enter')
  assert.equal(await focus(), 'close')
  await snap('settings')
  await scan('options')
  await key('Shift+Tab')
  assert.equal(await focus(), 'defaults')
  await key('Tab')
  assert.equal(await focus(), 'close')
  assert.equal(await by('reduced').isChecked(), true)
  await by('timing').selectOption('auto')
  for (const id of ['large', 'contrast', 'sticky', 'light', 'wait', 'mute']) await by(id).check()
  await by('effects').focus()
  await key('Home')
  await key('Escape')
  assert.equal(await focus(), 'settings')
  await p.reload()
  await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  await by('settings').click()
  assert.equal(await by('effects').inputValue(), '0')
  assert.equal(await by('timing').inputValue(), 'auto')
  await p.setViewportSize({ width: 320, height: 568 })
  await snap('small-settings')
  await scan('compact options')
  await key('Escape')
  await by('player').click()
  await scan('bowler')
  await key('Escape')
  await by('instructions').click()
  await scan('help')
  await key('Escape')
  await by('mode').click()
  await by('length').click()
  await snap('small-title')
  await visibleControls('title')
  await by('start').click()
  await by('score').click()
  await scan('scorecard')
  await snap('scorecard')
  await key('Escape')
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1024, 768],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    await snap(width)
    await visibleControls(width)
  }
  await scan('free limbs')
  for (const k of ['q', 'w', 'o']) await key(k)
  await p.waitForFunction(() => document.querySelectorAll('.held').length === 3)
  await key('ArrowRight')
  await key('i')
  await p.waitForFunction(() => document.querySelector('#announce').textContent.includes('Standing pins'))
  await key('p')
  await by('ui').locator('.shot').waitFor()
  await snap('release')
  await by('skip').waitFor()
  await p.waitForTimeout(1700)
  await scan('result')
  await key('Enter')
  await by('bowl').waitFor()
  await key('Escape')
  await scan('pause')
  await by('settings').click()
  await by('defaults').click()
  await by('tap').check()
  await by('timing').selectOption('slow')
  await key('Escape')
  assert.equal(await focus(), 'settings')
  await key('Escape')
  await key('Space')
  await p.waitForTimeout(600)
  assert.equal(await by('ui').getAttribute('class'), 'wind')
  assert.ok(parseFloat(await by('cursor').evaluate((el) => el.style.left)) < 45)
  await key('Space')
  await p.waitForSelector('.shot')
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await by('resume').waitFor()
  await by('restart').click()
  await by('confirm').click()
  await by('bowl').waitFor()
  assert.equal(await p.locator('.sum b').textContent(), '0')
  await p.evaluate(() => {
    const gl = document.querySelector('#game').getContext('webgl2')
    window.ext = gl.getExtension('WEBGL_lose_context')
    window.ext.loseContext()
  })
  await by('load').waitFor()
  await p.waitForTimeout(300)
  await p.evaluate(() => window.ext.restoreContext())
  await by('load').waitFor({ state: 'detached' })
  await by('resume').click()
  await by('bowl').waitFor()
  await snap('restored')
  await key('Escape')
  await by('settings').click()
  await by('tap').uncheck()
  await key('Escape')
  await key('Escape')
  await by('bowl').focus()
  await p.keyboard.down('Space')
  await p.waitForSelector('#ui.wind')
  await p.keyboard.up('Space')
  await p.waitForSelector('.shot')
  console.log('Checks', errors, findings.length)
  assert.deepEqual(errors, [])
  assert.deepEqual(findings, [])
} finally {
  await browser.close()
}
