import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
mkdirSync('public', { recursive: true })
const { data, info } = await sharp('art/logo.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
for (let i = 0; i < data.length; i += 4) {
  const key = Math.min(data[i], data[i + 2]) - data[i + 1]
  if (key > 45) {
    const a = 1 - Math.min(1, (key - 45) / 168)
    data[i + 3] = Math.round(255 * a)
    if (a < 1) {
      data[i] = Math.min(data[i], data[i + 1] + 10)
      data[i + 2] = Math.min(data[i + 2], data[i + 1] + 40)
    }
  }
}
await sharp(data, { raw: info })
  .trim({ threshold: 24 })
  .resize(1250)
  .webp({ quality: 94 })
  .toFile('public/logo.webp')
for (const id of ['vista', 'mural', 'maple'])
  await sharp('art/' + id + '.png')
    .webp({ quality: 90 })
    .toFile('public/' + id + '.webp')
const sheet = sharp('art/posters.png')
const { width: w, height: h } = await sheet.metadata()
for (let i = 0; i < 3; i++)
  await sheet
    .clone()
    .extract({ left: Math.round((w * i) / 3) + 5, top: 0, width: Math.floor(w / 3) - 10, height: h })
    .resize(480)
    .webp({ quality: 92 })
    .toFile('public/print' + i + '.webp')
