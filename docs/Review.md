# Potato Bowling • Release review

December 14, 2026

**Verdict** — Ready for local playtesting. The browser and standalone builds passed the checks below. Before a public release, prioritize real-device controls, manual screen reader play, and sustained performance on lower-powered devices.

## Changes players will notice

| Finding | Change |
| --- | --- |
| On release the arm snapped to the meter position. The potato reset its orientation when physics took over. | The forward stroke starts from the rendered pose and accelerates through the release. The potato carries its orientation into the roll. The lead foot finishes its slide before the hips settle. |
| Celebration height depended on when the pins fell. | Each strike and spare now has a single crouch, takeoff, landing and settle. Misses have a separate shoulder and head dip. |
| A player could lose keyboard focus or activate a potato when trying to bowl. | Keyboard and pointer actions have separate handling. Dialogs contain Tab focus and remember the return control. Switching away cancels a windup and pauses the game. |
| Color and split-second timing were required for a straight release. | Stripes, a text cue and an optional tone identify the release window. Slow timing, two-tap throws, automatic release and latching limb controls are available independently. |
| The reduced-motion camera still chased the potato. | Fixed camera views, a still guide and no celebration cut. Impact flashes, particles and shake can also be turned off independently of the camera. |
| The ten-frame strip was hard to read at phone widths. | Tap the strip or press S for a larger table. Press I with a screen reader to hear aim, pin positions and score. The result can wait for an explicit Next roll. |
| Options were limited and difficult to find. | Open the gear before play or Settings while paused. Music, effects, mute, high contrast, larger text, reduced motion and a lower-resolution mode are saved locally when storage is available. |

## Verification

| Check | Observed result |
| --- | --- |
| Build and packaging | TypeScript and Vite passed. The delivered standalone HTML matched the tested build byte for byte. The offline bundle is about 11.3 MB. Vite warns about the size of the JavaScript chunk containing the physics engine. |
| Scoring and physics | 10 tests passed. Coverage includes 1,000 seeded games comparing running and final totals, invalid inputs, perfect games, final-frame bonuses, bank shots, gutters and remaining pins. |
| End-to-end play | Five- and ten-frame games completed and restarted during the review. The final served build passed desktop and emulated touch smoke tests, including Arcade and Free limbs. |
| Animation | Inspected 24 sampled frames of a Hot yam strike, from approach through the release and landing. See the strike sequence. |
| Keyboard and display | Checked focus, Escape, assisted throws, hold and tap input, saved settings, pause, restart and control visibility. Layouts included 320 × 568, 390 × 844, 568 × 320, 844 × 390, 1024 × 768 and 1280 × 800. |
| Automated accessibility | Axe-core reported zero violations across nine tested states in Chrome. These covered the title, settings at two sizes, bowler, instructions, expanded scorecard, Free limbs, result and pause. Automated scans cover only some accessibility requirements. |
| Recovery | Simulated loss and restoration of the WebGL context. The game returned paused and resumed. Verified the WebGL unavailable message and a complete throw without storage or Web Audio. |

## Remaining release checks

1. Play through a full match with VoiceOver and NVDA. Check announcement timing, score table navigation and whether the timing alternatives work well for players using assistive input.
2. Check Safari on a physical iPhone and Chrome on Android in both orientations, including pinch zoom, notches, gestures and interrupted audio. Touch input here was emulated in Chrome.
3. Measure frame pacing, battery and memory across repeated matches on intended hardware. Performance mode targets 30 fps. The frame sheet measures poses, not real-time frame rate.
4. Have new players test both modes. In particular, check whether they can see the remaining pins and understand how to line up a spare without coaching.

## Repeat the checks

Run `npm test` and `npm run portable` in the project. With the development server running or `GAME_URL` set to the built game, use `npm run smoke`, `npm run smoke -- --mobile`, `npm run round`, `npm run round -- --ten`, `npm run access`, `npm run motion` and `node tests/resilience.mjs`. Browser checks require local Chrome.
