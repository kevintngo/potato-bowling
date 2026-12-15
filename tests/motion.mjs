import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 800, height: 500 } })
  await p.addInitScript(() => {
    let q = [],
      now
    window.requestAnimationFrame = (fn) => q.push(fn)
    window.advance = (ms) => {
      now ??= performance.now()
      while (ms > 0.001) {
        const h = Math.min(ms, 1000 / 30)
        now += h
        ms -= h
        for (const fn of q.splice(0)) fn(now)
      }
      return document.getElementById('game').toDataURL('image/jpeg', 0.92).split(',')[1]
    }
  })
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:5187/')
  await p.waitForFunction(() => !!document.querySelector('#start'), null, { polling: 100 })
  const tiles = []
  const sample = async (ms) => {
    let data = await p.evaluate((ms) => window.advance(ms), ms)
    tiles.push({
      input: await sharp(Buffer.from(data, 'base64')).resize(300).toBuffer(),
      left: (tiles.length % 4) * 300,
      top: Math.floor(tiles.length / 4) * 188,
    })
  }
  await p.keyboard.press('Enter')
  for (const dt of [33, 99, 160, 350]) await sample(dt)
  await p.keyboard.press('3')
  for (let i = 0; i < Number(process.env.TAPS || 3); i++) await p.keyboard.press('ArrowRight')
  await p.keyboard.down('Space')
  for (const dt of [150, 260, 245, 130]) await sample(dt)
  await p.keyboard.up('Space')
  for (const dt of [17, 66, 80, 80, 90, 90, 120, 360]) await sample(dt)
  await p.evaluate(() => window.advance(3000))
  for (let i = 0; i < 50; i++) {
    if (await p.locator('#ui.reaction,#ui.ready').count()) break
    await p.evaluate(() => window.advance(50))
  }
  console.log(await p.locator('#ui').getAttribute('class'), await p.locator('#announce').textContent())
  for (const dt of [33, 100, 90, 110, 110, 180, 120, 500]) await sample(dt)
  await sharp({ create: { width: 1200, height: 1128, channels: 3, background: '#112233' } })
    .composite(tiles)
    .jpeg({ quality: 94 })
    .toFile('test-results/motion.jpg')
} finally {
  await browser.close()
}
