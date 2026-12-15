import { make } from './fal.mjs'
import { copyFileSync, mkdirSync } from 'node:fs'
const sounds = {
  crash: [
    2.7,
    'Realistic ten pin bowling strike in a wooden bowling alley. Immediate loud solid impact and a dozen hollow maple pins tumble scattering fast with bright clattering bounces, subtle room reverb decay. Isolated, no crowd.',
  ],
  roll: [
    2,
    'A heavy bowling ball starts moving fast across a smooth wooden bowling lane in stereo, low resonant soft rolling thunder rumble, continuous, no crash, no pins.',
  ],
  swing: [0.6, 'Cartoon animation sports game fast arm swoosh fwoop whoosh passing, crisp and close.'],
  pop: [
    1.3,
    'One explosive cartoon pop, sudden bassy big airy THOOM and bright fizzy sparkling trail. Videogame powerup effect.',
  ],
  cheer: [
    2.4,
    'A dozen spectators in a small bowling club burst into excited whoops and applause at a big win, cheerful short crowd reaction, no music, no words.',
  ],
  spring: [0.8, 'A single plucky bouncy rubber cartoon boing spring sound as a potato bounces.'],
  thump: [
    0.55,
    'A single low solid heavy bowling ball hitting a hardwood floor. One tight resonant punchy thud, close and dry.',
  ],
}
mkdirSync('public/audio', { recursive: true })
for (const [id, [duration_seconds, text]] of Object.entries(sounds)) {
  await make(
    id + '.mp3',
    'elevenlabs/sound-effects/v3',
    { text, duration_seconds, prompt_influence: 0.65, output_format: 'mp3_44100_192' },
    duration_seconds * 0.002
  )
  copyFileSync('art/' + id + '.mp3', 'public/audio/' + id + '.mp3')
}
await make(
  'sunset.mp3',
  'elevenlabs/music/v2.5',
  {
    music_length_ms: 60000,
    force_instrumental: true,
    output_format: 'mp3_48000_192',
    prompt:
      'Playful upbeat retro breezy 1960s surf funk instrumental jam loop at 115 bpm for a cheerful bowling game in a countryside sunset diner. Warm round walking electric bass, very clean twangy muted surf guitar chords, light shuffling drum kit rimshots with tambourine and witty Wurlitzer organ melody. Sunny, groovy, relaxed, a spring in the step. Polished wide modern game mix. Stays consistent medium energy for background play. Instrumental only, no voices, no sound effects, no dramatic transitions, clean start on downbeat, ends back on tonic.',
  },
  0.6
)
copyFileSync('art/sunset.mp3', 'public/audio/sunset.mp3')
