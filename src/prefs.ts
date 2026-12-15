import { storage } from './sound'
const osMotion = matchMedia('(prefers-reduced-motion: reduce)')
function defaults() {
  return {
    reduced: osMotion.matches,
    contrast: matchMedia('(prefers-contrast: more)').matches,
    large: false,
    quiet: false,
    light: false,
    sticky: false,
    wait: false,
    cue: true,
    tap: false,
    timing: 'normal',
  }
}
export const prefs = defaults()
export type Preference = keyof typeof prefs
function apply() {
  for (const key of ['reduced', 'large', 'contrast'] as const)
    document.documentElement.classList.toggle(key, prefs[key])
}
export function setPref(key: string, value: string | boolean, persist = true) {
  if (!Object.hasOwn(prefs, key)) return
  if (key === 'timing') {
    if (typeof value !== 'string' || !['normal', 'slow', 'auto'].includes(value)) return
    prefs.timing = value
  } else {
    if (typeof value !== 'boolean') return
    prefs[key as Exclude<Preference, 'timing'>] = value
  }
  if (persist) storage.save('option-' + key, String(value))
  apply()
}
for (const key of Object.keys(prefs)) {
  const val = storage.read('option-' + key)
  if (val) setPref(key, val === 'true' ? true : val === 'false' ? false : val, false)
}
apply()
osMotion.addEventListener('change', () => {
  if (!storage.read('option-reduced')) setPref('reduced', osMotion.matches, false)
})
export function resetPrefs() {
  Object.assign(prefs, defaults())
  for (const key of Object.keys(prefs)) storage.save('option-' + key, '')
  apply()
}
