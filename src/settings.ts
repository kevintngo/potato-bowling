import { prefs, resetPrefs, setPref, type Preference } from './prefs'
import type { Sound } from './sound'

function check(id: Preference | 'mute', title: string, description = '', checked = !!prefs[id as Preference]) {
  return `<label class="option"><span>${title}${description ? '<small>' + description + '</small>' : ''}</span>
   <input id="${id}" type="checkbox" role="switch" ${checked ? 'checked' : ''}></label>`
}
function volume(id: string, title: string, value: number) {
  const level = Math.round(value * 100)
  return `<div class="volume"><label for="${id}">${title}</label>
 <input id="${id}" type="range" min="0" max="100" value="${level}" aria-valuetext="${level}%"><span aria-hidden="true">${level}%</span></div>`
}
export function settings(sound: Sound) {
  return `<section class="dialog options">
 <header><h2>Settings</h2><button id="close" class="gold small">Done</button></header>
 <div class="optionsGrid">
 <div><h3>Bowling</h3>
 <label class="option timing">Release timing<select id="timing">${['Standard', 'Slow', 'Automatic']
   .map((s, i) => {
     const value = ['normal', 'slow', 'auto'][i]
     return (
       '<option value="' + value + '" ' + (prefs.timing === value ? 'selected' : '') + '>' + s + '</option>'
     )
   })
   .join('')}</select></label>
 <p id="timingHint">${timingHint()}</p>
 ${check('tap', 'Tap to bowl', 'Press once to start and again to release.')}
 ${check('sticky', 'Lock limb keys', 'In Free limbs, tap Q, W and O to hold each pose.')}
 ${check('wait', 'Wait for Next roll', 'Keep results up until you continue.')}
 <h3>Sound</h3>
 ${check('mute', 'Mute all sound', '', sound.muted)}
 ${volume('volume', 'Music', sound.volume)}
 ${volume('effects', 'Effects', sound.effects)}
 ${check('cue', 'Release tone', 'A high note marks the striped zone.')}
 </div>
 <div><h3>Display</h3>
 ${check('reduced', 'Reduce motion', 'Fixed camera views, still menus and no impact effects.')}
 ${check('quiet', 'Skip impact effects', 'Remove flashes, camera shake and particles.')}
 ${check('contrast', 'High contrast', 'Solid panels and brighter outlines.')}
 ${check('large', 'Larger text', 'Enlarge menus and lane prompts.')}
 ${check('light', 'Performance mode', 'Lower resolution and a 30 fps target.')}
 <button id="defaults" class="plain">Reset settings</button>
 <p id="settingsNote" role="status">Changes apply immediately. Scores stay saved when you reset settings.</p>
 </div></div>
 </section>`
}
function timingHint() {
  return prefs.timing === 'auto'
    ? 'One press releases at the center of the zone. You still aim and control any free limbs.'
    : prefs.timing === 'slow'
      ? 'The meter takes 2.5 times as long. Release in the striped zone.'
      : 'Release when the marker reaches the striped zone.'
}
export function configure(input: HTMLInputElement | HTMLSelectElement, sound: Sound) {
  const id = input.id
  if (input instanceof HTMLSelectElement) {
    setPref(id, input.value)
    document.querySelector('#timingHint')!.textContent = timingHint()
    const tap = document.querySelector<HTMLInputElement>('#tap')!
    tap.disabled = prefs.timing === 'auto'
  } else if (input.type === 'range') {
    const v = Number(input.value) / 100
    if (id === 'volume') sound.mix(v)
    else sound.setEffects(v)
    input.setAttribute('aria-valuetext', input.value + '%')
    input.nextElementSibling!.textContent = input.value + '%'
  } else if (id === 'mute') {
    if (input.checked !== sound.muted) sound.toggle()
  } else {
    setPref(id, input.checked)
    if (id === 'light') window.dispatchEvent(new Event('resize'))
  }
}
export function restore(sound: Sound) {
  resetPrefs()
  sound.mix(0.34)
  sound.setEffects(0.85)

  window.dispatchEvent(new Event('resize'))
}
