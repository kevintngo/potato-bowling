import { make, uploadView } from './fal.mjs'
import { readFileSync, existsSync } from 'node:fs'
if (!existsSync('art/blank.png')) {
  const ref = await uploadView('turn.png', readFileSync('art/turn.png'))
  await make(
    'blank.png',
    'google/nano-banana-3/edit',
    {
      image_urls: [ref],
      prompt: `Make a single very specific change to the 3D modeling sheet. REMOVE ALL FACIAL FEATURES in all four views. FACE MUST BE COMPLETELY BLANK AND SMOOTH, NO EYES, NO EYEBROWS, NO EYELASHES, NO MOUTH, NO FRECKLES, NO EYE SOCKETS OR LIPS. Leave just the little rounded button nose bump and both ears. Plain clean smooth skin on face for painting expressions onto later. Like a blank vinyl doll head. Preserve every other detail exactly including hair, cap, costume, back patch and skin color, silhouette, pose, proportions, relative position, spacing, size and views and white background. Keep her entire body in frame in all four angles. No labels, no text.`,
      aspect_ratio: '16:9',
      resolution: '2K',
      output_format: 'png',
      thinking_level: 'high',
    },
    0.2
  )
}
