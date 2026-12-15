# Potato Bowling

[**Play in your browser**](https://kevintngo.github.io/potato-bowling/)

[![Potato Bowling at Lucky Spud Lanes](public/social.jpg)](https://kevintngo.github.io/potato-bowling/)

Pick a potato, line up your shot, and send it down lane 03. Play five frames for a quick game or ten for a full match. The game runs in a browser with WebGL 2 and saves your settings and best scores locally.

## How to play

Start with **Arcade**. Aim just to one side of the head pin. Hold the bowl button to swing back, then release when the marker enters the striped zone. A high note and the words **Release now!** mark the window. Early and late throws drift.

The **Russet** rolls straight and never runs out. The **Spring** can bank off a rail to reach a tricky spare. The **Hot yam** bursts when it hits a pin. Save the special potatoes for difficult shots.

For a bigger challenge, choose **Free limbs**. Extend the left arm for balance, bend the lead leg, lift the trailing leg, then swing with the right arm. On touchscreens, tap each limb to lock it into position.

| Action | Keyboard | Touch or mouse |
| --- | --- | --- |
| Aim | A / D or ← / →, hold Shift for precision | Drag across the lane or use the arrows |
| Bowl | Hold and release Space | Hold and release the bowl button |
| Control limbs | Q left arm, W left leg, O right leg, P throwing arm | Tap the limb buttons and use the bowl button |
| Choose a potato | 1 / 2 / 3 | Select a potato |
| Open the scorecard | S | Select the frame strip |
| Pause or go back | Esc | Pause or Back |
| Mute | M | Speaker button |
| Continue | Space or Enter | Next roll |

A strike earns the next two rolls as a bonus. A spare earns the next roll. The scorecard shows pending totals until those rolls land. Perfect games score 150 in five frames and 300 in ten.

## Settings

Open the gear on the title screen or choose **Settings** while paused.

- Slow the meter, enable automatic release, or use two taps instead of holding the bowl button.
- Lock limb keys to set up a throw one key at a time. Enable **Wait for Next roll** to review each result at your own pace.
- Choose a fixed camera, turn off impact effects, increase contrast, or enlarge text. Press **I** for a screen reader announcement of aim, pin positions, and score.
- Adjust music and effects separately. Performance mode lowers render resolution and targets 30 fps.

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5187/). The game includes its playable assets and requires no API keys.

## Build and test

| Command | Purpose |
| --- | --- |
| `npm test` | Check scoring, frame rules, and pin physics |
| `npm run build` | Type-check and build the static site in `dist/` |
| `npm run portable` | Create a self-contained `dist/Potato Bowling.html` for offline play |
| `npm run preview` | Serve the production build locally |

Browser tests use a local Chrome installation. Start the development server first or set `GAME_URL` to the build you want to test.

```sh
npm run smoke
npm run smoke -- --mobile
npm run round -- --ten
npm run access
npm run motion
node tests/resilience.mjs
```

After pushing the source to `main`, run `npm run deploy` to build the site and publish `dist/` to the `gh-pages` branch. GitHub Pages serves the root of that branch.
