import sharp from 'sharp'
import { existsSync } from 'node:fs'
import { uploadView, make } from './fal.mjs'
if (existsSync('art/captain.glb')) process.exit(0)
const { width, height } = await sharp('art/captain.png').metadata()
const urls = []
for (const [i, [left, right]] of [
  [0, 412],
  [412, 700],
  [700, 1100],
  [1100, 1440],
].entries()) {
  const bounds = [left, right].map((x) => Math.round((x / 1440) * width))
  const name = ['front', 'left', 'back', 'right'][i] + '.png'
  const cut = await sharp('art/captain.png')
    .extract({ left: bounds[0], top: 0, width: bounds[1] - bounds[0], height })
    .png()
    .toBuffer()
  const image = await sharp(cut).trim({ background: '#fff', threshold: 26 }).png().toBuffer()
  const box = await sharp(image)
    .resize(1152, 1152, { fit: 'contain', background: 'white' })
    .extend({ top: 52, bottom: 52, left: 52, right: 52, background: 'white' })
    .png()
    .toBuffer()
  urls.push(await uploadView(name, box))
}
await make(
  'captain.glb',
  'tripo3d/h3.5/multiview-to-3d',
  { image_urls: urls, texture: true, pbr: true, texture_quality: 'detailed', geometry_quality: 'detailed' },
  0.65
)
