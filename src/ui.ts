import { asset } from './gfx'
import { storage } from './sound'
import { Match, moods, sound } from './match'
import { details, names } from './props'
import type { Kind } from './lane'
import { prefs } from './prefs'
import { settings, configure, restore } from './settings'
import { renderer } from './camera'
import type { Game } from './score'
import './style.css'

const paths = {
  settings:
    'M10 2h4l.55 2.6 2.2 1.2 2.5-.8 2 3.5-2 1.8v3.4l2 1.8-2 3.5-2.5-.8-2.2 1.2L14 22h-4l-.55-2.6-2.2-1.2-2.5.8-2-3.5 2-1.8v-3.4l-2-1.8 2-3.5 2.5.8 2.2-1.2z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  pause: 'M8 5v14 M16 5v14',
  play: 'M7 4l13 8-13 8z',
  close: 'M6 6l12 12M6 18 18 6',
  back: 'M20 12H4m7-7-7 7 7 7',
  updown: 'M7 9l5-5 5 5m-10 6 5 5 5-5',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  glasses:
    'M2 13a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0 M13.6 13a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0 M10 12q2-2 4 0M2 13l2-7m18 7-2-7',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0 M9 9a3 2.8 0 1 1 4 2.5q-1 .6-1 2M12 17h.01',
  restart: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  expand: 'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
}
const icon = (key: keyof typeof paths) =>
  `<svg viewBox="0 0 24 24" fill="${key === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${key === 'pause' ? 4 : 2.35}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
const key = (s: string) => '<kbd>' + s + '</kbd>'
const $ = (id: string) => document.querySelector<HTMLElement>('#' + id)!
const btn = (id: string, txt: string, cls = '', label = '') =>
  `<button type="button" id="${id}" class="${cls}" ${label ? 'aria-label="' + label + '" title="' + label + '"' : ''}>${txt}</button>`
const circle = (id: string, k: keyof typeof paths, title: string) => btn(id, icon(k), 'circle', title)
const titles = ['Smile', 'Laugh', 'Wink', 'Focus', 'Surprise']
const pad = (n: number) => String(n).padStart(2, '0')
function scorecard(g: Game) {
  const total = g.totals
  return `<div class="scores"><button type="button" aria-label="Score ${g.running}. Open scorecard" id="score"></button><div aria-hidden="true" class="card frames n${g.length}">${Array.from(
    { length: g.length },
    (_, i) => {
      const row = g.symbols(i)
      return `<div class="frame ${i === g.index && !g.complete ? 'now' : ''}"><small>${i + 1}</small><span>${Array.from({ length: i === g.length - 1 ? 3 : 2 }, (_, j) => '<i>' + (row[j] ?? '') + '</i>').join('')}</span><strong>${total[i] ?? ''}</strong></div>`
    }
  ).join('')}<div class="sum"><small>Score</small><b>${g.running}</b></div></div></div>`
}
function expanded(m: Match) {
  const totals = m.game.totals
  const rows = Array.from({ length: m.game.length }, (_, i) => {
    const shots = m.game
      .symbols(i)
      .map((s) => (s === 'X' ? 'Strike' : s === '/' ? 'Spare' : s === '–' ? 'Miss' : s))
    return `<tr ${!m.game.complete && i === m.game.index ? 'aria-current="step"' : ''}><th scope="row">${i + 1}</th><td>${shots.join(' · ') || '—'}</td><td>${totals[i] ?? (shots.length ? 'Pending' : '—')}</td></tr>`
  }).join('')
  return `<section class="dialog options detail"><header><h2>Scorecard</h2>${btn('close', 'Back', 'gold small')}</header>
 <h3>Score · ${m.game.running}</h3>
 <table><thead><tr><th>Frame</th><th>Rolls</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
 <p>Totals include bonuses once the next rolls are in.</p>
 ${m.page === 'ready' ? '<p>Standing pins · ' + m.remaining + '</p>' : ''}</section>`
}
function help() {
  return `<section class="dialog help"><h2>How to bowl</h2>
  <h3>Line up the shot</h3><p>Drag across the lane or use ${key('A')} ${key('D')} to aim. Hold Shift for fine adjustments. Press I to hear the aim and standing pins with a screen reader. Aim is measured in centimeters from center. Press S or select the scorecard for larger scores and pin positions.</p>
  <h3>Arcade</h3><p>Hold ${key('Space')} or the bowl button to swing back. Release inside the striped zone for a straight throw. Early or late releases drift. Settings offers slow timing, automatic release and a two-tap throw.</p>
  <h3>Free limbs</h3><p>Hold ${key('Q')} to reach with your left arm, ${key('W')} to bend your left leg and ${key('O')} to lift your right leg. Hold ${key('P')} to swing your right arm, then release it in the stripes. Tap a limb button to lock it in or enable Lock limb keys in Settings.</p>
  <h3>Choose a spud</h3><p>${key('1')} Russets roll straight. ${key('2')} Springs bounce off a rail. ${key('3')} Hot yams burst on impact. Special spuds are limited.</p>
  <p>Clear all ten pins in one throw for a strike (X) or two for a spare (/). The next two rolls count toward a strike, the next one toward a spare.</p>
  ${btn('close', 'Back', 'gold small')}</section>`
}
function pause() {
  return `<section class="dialog pause"><h2>Paused</h2>
    ${btn('resume', icon('play') + 'Resume', 'gold small')}
    ${btn('instructions', 'How to bowl', 'plain')}
    ${btn('settings', icon('settings') + 'Settings', 'plain')}
    ${btn('restart', 'Restart game', 'plain')}
    ${btn('home', 'Title screen', 'plain')}
  </section>`
}
function title(m: Match) {
  return `<div class="title fade">
    <img src="${asset('logo.webp')}" class="logo" alt="Potato Bowling" draggable="false">
    ${btn('start', icon('play') + 'Play', 'gold')}
    <div class="settings">
    ${btn('mode', (m.manual ? 'Free limbs' : 'Arcade') + icon('updown'), 'selector', (m.manual ? 'Free limbs' : 'Arcade') + ', change controls')}
    ${btn('length', m.length + ' frames' + icon('updown'), 'selector', m.length + ' frames, change game length')}
    </div></div>
    <div class="footer">${btn('instructions', icon('help') + 'How to bowl', 'link')}${btn('player', icon('glasses') + 'Bowler', 'link')}</div>`
}
function player(m: Match) {
  return `<div class="show card fade">
    <div class="eyebrow">Lucky Spud Lanes</div>
    <h2>The bowler</h2>
    <div class="switch">${circle('prev', 'left', 'Previous expression')}<strong>${titles[m.face]}</strong>${circle('next', 'right', 'Next expression')}</div>
    ${btn('paint', 'Face paint <b>' + (m.ink ? 'On' : 'Off') + '</b>', 'plain')}
    ${btn('specs', 'Glasses <b>' + (m.glasses ? 'On' : 'Off') + '</b>', 'plain')}
    ${btn('held', 'Potato <b>' + names[m.kind] + '</b>', 'plain')}
    <div class="turn">${btn('rotateL', '↶', 'plain', 'Turn left')}<span>Turn bowler</span>${btn('rotateR', '↷', 'plain', 'Turn right')}</div>
    ${btn('home', icon('back') + 'Back', 'gold small')}</div>`
}
function finish(m: Match) {
  const g = m.game
  const strikes = g.frames.flatMap((_, i) => g.symbols(i)).filter((s) => s === 'X').length
  const spares = g.frames.flatMap((_, i) => g.symbols(i)).filter((s) => s === '/').length
  return `<section class="recap dialog fade"><div class="eyebrow">${m.manual ? 'Free limbs' : 'Arcade'} &nbsp; / &nbsp; ${g.length} frames</div>
  <h2>${g.score > m.best ? 'New best!' : 'Game over'}</h2>
  <div class="tally"><div><strong>${g.score}</strong>Score</div><div><strong>${strikes}</strong>Strikes</div><div><strong>${spares}</strong>Spares</div><div><strong>${Math.max(g.score, m.best)}</strong>Best</div></div>
  ${scorecard(g)}
  ${btn('start', icon('restart') + 'Play again', 'gold small')}${btn('home', 'Title screen', 'plain')}</section>`
}
const limbs = [
  ['KeyQ', 'Left arm'],
  ['KeyW', 'Left leg'],
  ['KeyO', 'Right leg'],
]
function hud(m: Match) {
  const g = m.game
  const waiting = m.waiting
  const result = m.page === 'result' || m.page === 'reaction'
  const frame = result ? m.delivery.frame : g.index + 1
  const shot = result ? m.delivery.ball : g.current.length + 1
  return `<div class="stat">${scorecard(g)}<div class="tag">Frame ${pad(frame)} &nbsp; / &nbsp; Roll ${shot}</div></div>
    ${
      waiting
        ? `<div class="kit">
      <div id="picks">${names.map((n, i) => `<button class="spud ${i === m.kind ? 'chosen' : ''}" id="pick${i}" aria-pressed="${m.kind === i}" title="${details[i]}" ${m.stock[i] ? '' : 'disabled'}><img src="${images[i]}" alt=""><span>${n}</span><em>${i + 1}</em>${i ? '<b>×' + m.stock[i] + '</b>' : ''}</button>`).join('')}</div>
      <div class="ability">${details[m.kind]}</div>
    </div>
    <div class="aim">${btn('left', icon('left'), 'nudge', 'Aim left')}<span><i>A</i> Aim <i>D</i><small id="target"></small></span>${btn('right', icon('right'), 'nudge', 'Aim right')}</div>
    <div class="action">
    ${m.manual ? `<div class="limbs">${limbs.map(([id, n]) => btn(id, key(id.slice(-1)) + n)).join('')}</div>` : ''}
    <button id="bowl" class="gold small">${key(m.manual ? 'P' : 'Space')}<span>${prefs.timing === 'auto' ? (m.page === 'ready' ? 'Auto bowl' : 'Bowling…') : m.page === 'ready' ? (prefs.tap ? 'Tap to bowl' : 'Hold to bowl') : prefs.tap ? 'Tap again' : 'Release!'}</span></button>
    </div>
    <div id="meter" class="${m.page === 'wind' ? 'active' : ''}"><strong id="zone">Aim for stripes</strong><div class="bar"><i></i><div id="cursor"></div></div></div>`
        : result
          ? `<div class="outcome"><h1>${m.label}</h1><span>${m.sub}</span></div>${btn('skip', m.game.complete ? 'Results' : 'Next roll', 'skip')}`
          : `<div class="shot">${m.feedback()}</div>`
    }
  `
}
const images: string[] = []
export function ui(m: Match, icons: string[]) {
  images.push(...icons)
  const el = $('ui')
  const pointers = new Map<number, string>()
  const touchKeys = new Set<string>()
  let drag = -1,
    lastX = 0
  let oldPage = '',
    oldModal = '',
    returnTo = '',
    heldBy = '',
    lastHint = '',
    timer = 0
  const say = (message: string) => {
    clearTimeout(timer)
    $('announce').textContent = message
  }
  function resetInput() {
    pointers.clear()
    touchKeys.clear()
    m.keys.clear()
    heldBy = ''
    drag = -1
  }
  function overlay() {
    switch (m.modal) {
      case 'score':
        return expanded(m)
      case 'settings':
        return settings(sound)
      case 'instructions':
        return help()
      case 'pause':
        return pause()
      case 'restart':
      case 'quit':
        return `<section class="dialog pause"><h2>${m.modal === 'restart' ? 'Restart game?' : 'Leave game?'}</h2>
     <p>Your current game will be lost.</p>${btn('close', 'Keep playing', 'gold small')}${btn('confirm', m.modal === 'restart' ? 'Restart' : 'Leave game', 'plain')}</section>`
    }
  }
  function draw() {
    const active = document.activeElement?.id || ''
    const switched = oldPage !== m.page
    const opening = m.modal && m.modal !== oldModal
    if (opening && !oldModal) returnTo = active
    if (m.modal || !m.waiting) resetInput()
    if (m.modal) clearTimeout(timer)
    const view =
      m.page === 'title' ? title(m) : m.page === 'player' ? player(m) : m.page === 'finish' ? finish(m) : hud(m)
    const modal = m.modal
      ? `<div class="shade" role="dialog" aria-modal="true" aria-labelledby="dialogTitle">${overlay()}</div>`
      : ''
    el.className = m.open ? 'entry ' + m.page + 'Screen' : m.page
    el.innerHTML = `<div id="view" tabindex="-1" ${m.modal ? 'inert' : ''}>${view}
    <div class="tools">${circle('audio', sound.muted ? 'mute' : 'sound', sound.muted ? 'Unmute' : 'Mute')}${document.fullscreenEnabled ? circle('screen', 'expand', 'Toggle fullscreen') : ''}${m.open || m.page === 'finish' ? circle('settings', 'settings', 'Settings') : circle('pause', 'pause', 'Pause')}</div></div>${modal}`
    let focus = active
    if (m.modal) {
      const h = el.querySelector<HTMLElement>('.shade h2')!
      h.id = 'dialogTitle'
      h.tabIndex = -1
      if (opening)
        focus =
          m.modal === 'pause'
            ? oldModal === 'settings' || oldModal === 'instructions'
              ? oldModal
              : 'resume'
            : m.modal === 'instructions'
              ? 'dialogTitle'
              : 'close'
      if (m.modal === 'settings') {
        ;($('tap') as HTMLInputElement).disabled = prefs.timing === 'auto'
      }
    } else if (oldModal) focus = switched ? (m.open ? 'start' : 'view') : returnTo || 'view'
    else if (switched) {
      if (m.page === 'ready') focus = 'view'
      if (m.page === 'finish') focus = 'start'
      if (m.page === 'player') focus = 'prev'
      if (m.page === 'title' && oldPage) focus = oldPage === 'player' ? 'player' : 'start'
      if (m.page === 'result' && prefs.wait) focus = 'skip'
    }
    if (m.page === 'ready' && m.manual)
      for (const [code] of limbs) $(code)?.setAttribute('aria-pressed', String(m.keys.has(code)))
    if (focus && $(focus)) $(focus).focus({ preventScroll: true })
    if (m.modal && focus === 'defaults') $('defaults').scrollIntoView({ block: 'nearest' })
    if (!m.modal && switched) {
      if (m.page === 'ready')
        say(
          'Frame ' +
            (m.game.index + 1) +
            ', roll ' +
            (m.game.current.length + 1) +
            '. ' +
            names[m.kind] +
            '. ' +
            m.targetHint +
            '. ' +
            $('bowl').innerText.replace(/\n/g, ' ') +
            '.'
        )
      if (m.page === 'result') say(m.label + '. ' + m.sub + '. Score ' + m.game.running + '.')
      if (m.page === 'finish')
        say('Game over. Score ' + m.game.score + '. Best ' + Math.max(m.best, m.game.score) + '.')
      if (m.page === 'swing') say(m.feedback())
    }
    oldModal = m.modal
    oldPage = m.page
  }
  m.onChange = draw
  draw()
  el.addEventListener('input', (e) => {
    if (
      m.modal === 'settings' &&
      (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)
    )
      configure(e.target, sound)
  })
  function lock(code: string) {
    if (touchKeys.has(code)) {
      touchKeys.delete(code)
      m.keys.delete(code)
    } else {
      touchKeys.add(code)
      m.keys.add(code)
    }
  }
  function throwPress(source: string) {
    if (m.page === 'wind') {
      if (prefs.timing !== 'auto' && !heldBy) m.release()
      return
    }
    if (m.page !== 'ready' || m.modal) return
    heldBy = prefs.tap || prefs.timing === 'auto' || source === 'toggle' ? '' : source
    m.wind()
  }
  const trigger = (id: string) => {
    if (!m.modal) sound.start()
    if (id !== 'start' && id !== 'audio' && !m.modal) sound.chime([520], 0.043)
    switch (id) {
      case 'start':
        m.start()
        return
      case 'player':
        m.inspect()
        return
      case 'home':
        if (m.modal === 'pause' && !m.game.complete && (m.game.current.length || m.game.index || !m.waiting))
          m.pause('quit')
        else m.home()
        return
      case 'restart':
        m.pause('restart')
        return
      case 'confirm':
        if (m.modal === 'restart') m.start()
        else m.home()
        return
      case 'mode':
        m.manual = !m.manual
        storage.save('manual', m.manual ? '1' : '0')
        break
      case 'length':
        m.length = m.length === 5 ? 10 : 5
        storage.save('length', String(m.length))
        break
      case 'paint':
        m.ink = !m.ink
        break
      case 'specs':
        m.glasses = !m.glasses
        break
      case 'held':
        m.kind = ((m.kind + 1) % 3) as Kind
        break
      case 'rotateL':
      case 'rotateR':
        m.spin += ((id === 'rotateL' ? -1 : 1) * Math.PI) / 6
        return
      case 'prev':
      case 'next':
        m.face = (m.face + (id === 'next' ? 1 : -1) + moods.length) % moods.length
        m.ink = true
        say(titles[m.face])
        break
      case 'pause':
      case 'close':
      case 'resume':
        m.pause()
        return
      case 'score':
      case 'settings':
      case 'instructions':
        m.pause(id)
        return
      case 'defaults':
        restore(sound)
        draw()
        $('settingsNote').textContent = 'Settings reset. Mute and scores are unchanged.'
        return
      case 'skip':
        m.next()
        return
      case 'audio':
        sound.toggle()
        say(sound.muted ? 'Sound muted' : 'Sound on')
        break
      case 'screen':
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
        else void document.documentElement.requestFullscreen().catch(() => say('Fullscreen unavailable'))
        return
      case 'left':
        m.move(-0.08)
        return
      case 'right':
        m.move(0.08)
        return
      case 'bowl':
        throwPress('toggle')
        return
      default:
        if (id.startsWith('pick')) {
          m.select(Number(id.slice(-1)) as Kind)
          say(names[m.kind] + '. ' + details[m.kind])
        } else if (limbs.some(([code]) => code === id)) lock(id)
        return
    }
    draw()
  }
  el.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest('button')?.id
    if (!id) return
    if (e.detail && ['bowl', 'left', 'right'].includes(id)) return
    trigger(id)
    if (e.detail && !m.modal && m.waiting) $('view').focus({ preventScroll: true })
  })
  window.addEventListener('pointerdown', (e) => {
    if (m.modal || e.button !== 0) return
    const id = (e.target as HTMLElement).closest('button')?.id
    if (id === 'bowl' || id === 'left' || id === 'right') {
      e.preventDefault()
      if (id === 'bowl' && [...pointers.values()].includes('swing')) return
      el.setPointerCapture(e.pointerId)
      const k = id === 'bowl' ? 'swing' : id === 'left' ? 'KeyA' : 'KeyD'
      pointers.set(e.pointerId, k)
      if (k === 'swing') throwPress('pointer')
      else {
        m.keys.add(k)
        m.move(k === 'KeyA' ? -0.04 : 0.04)
      }
    } else if (e.target === renderer.domElement && (m.waiting || m.page === 'player')) {
      drag = e.pointerId
      lastX = e.clientX
      renderer.domElement.setPointerCapture(drag)
    }
  })
  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag) return
    if (m.page === 'player') m.spin += (e.clientX - lastX) * 0.013
    else m.move(((e.clientX - lastX) * 4.1) / Math.min(1000, innerWidth))
    lastX = e.clientX
  })
  function up(e: PointerEvent) {
    const k = pointers.get(e.pointerId)
    if (e.pointerId === drag) drag = -1
    if (!k) return
    pointers.delete(e.pointerId)
    if (k === 'swing') {
      if (e.type !== 'pointerup') {
        heldBy = ''
        m.cancel()
      } else if (heldBy === 'pointer') m.release()
    } else m.keys.delete(k)
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    window.addEventListener(event, up)
  window.addEventListener('keydown', (e) => {
    const code = e.code
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (code === 'Escape') {
      e.preventDefault()
      if (!e.repeat && (m.modal || m.page !== 'title')) m.pause()
      return
    }
    if (m.modal) {
      if (
        ['PageUp', 'PageDown'].includes(code) &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault()
        const dialog = el.querySelector('.dialog')!
        dialog.scrollBy(0, dialog.clientHeight * (code === 'PageUp' ? -0.7 : 0.7))
      }
      if (code === 'Tab') {
        const controls = Array.from(el.querySelectorAll<HTMLElement>('.shade :is(button,input,select):enabled'))
        const i = controls.indexOf(document.activeElement as HTMLElement)
        e.preventDefault()
        controls[
          i === -1 && e.shiftKey
            ? controls.length - 1
            : (i + (e.shiftKey ? -1 : 1) + controls.length) % controls.length
        ].focus()
      }
      return
    }
    if (
      e.target instanceof HTMLButtonElement &&
      !(e.target.id === 'bowl' && code === 'Space') &&
      (code === 'Space' || code === 'Enter') &&
      e.target.matches(':focus-visible')
    ) {
      e.preventDefault()
      if (!e.repeat) e.target.click()
      return
    }
    if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    if (code === 'KeyS' && !m.open) {
      m.pause('score')
      return
    }
    if (code === 'KeyM') {
      trigger('audio')
      return
    }
    if ((m.page === 'title' || m.page === 'finish') && ['Space', 'Enter'].includes(code)) {
      m.start()
      return
    }
    if (m.page === 'player' && code.startsWith('Arrow')) {
      trigger(code === 'ArrowRight' ? 'next' : 'prev')
      return
    }
    if ((code === 'Space' || code === 'Enter') && (m.page === 'result' || m.page === 'reaction')) {
      m.next()
      return
    }
    if (!m.waiting) return
    if (code.startsWith('Arrow') || code === 'KeyD' || code === 'KeyA' || code.startsWith('Digit'))
      $('view').focus({ preventScroll: true })
    if (code === 'KeyI') {
      $('announce').textContent = ''
      requestAnimationFrame(() =>
        say(m.targetHint + '. Standing pins ' + m.remaining + '. Score ' + m.game.running)
      )
      return
    }
    if (['Digit1', 'Digit2', 'Digit3'].includes(code)) {
      trigger('pick' + (Number(code[5]) - 1))
      return
    }
    if (code === 'Space' || (m.manual && code === 'KeyP')) {
      throwPress(code)
      return
    }
    if (m.manual && prefs.sticky && limbs.some(([k]) => code === k)) {
      lock(code)
      return
    }
    if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(code))
      m.move((code === 'KeyA' || code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.015 : 0.04))
    m.keys.add(code)
  })
  window.addEventListener('keyup', (e) => {
    if (!touchKeys.has(e.code)) m.keys.delete(e.code)
    if (heldBy === e.code && heldBy) m.release()
  })
  function blur() {
    resetInput()
    if (!m.modal && !m.open && m.page !== 'finish') m.pause()
  }
  window.addEventListener('blur', blur)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      blur()
      if (sound.ctx?.state === 'running') void sound.ctx.suspend()
    } else if (!m.modal && sound.ctx?.state === 'suspended') void sound.ctx.resume()
  })
  return () => {
    if (!m.waiting) return
    $('cursor').style.left = m.meter * 100 + '%'
    const zone = prefs.timing === 'auto' ? 'Auto release' : m.inZone ? 'Release now!' : 'Aim for stripes'
    if ($('zone').textContent !== zone) $('zone').textContent = zone
    const hint = m.targetHint
    if ($('target').textContent !== hint) $('target').textContent = hint
    if (lastHint !== hint) {
      lastHint = hint
      clearTimeout(timer)
      if (m.aim !== 0)
        timer = window.setTimeout(() => {
          if (m.waiting && !m.modal) say(lastHint)
        }, 220)
    }
    if (m.manual)
      for (const [k] of limbs) {
        const on = m.keys.has(k)
        $(k).classList.toggle('held', on)
        if ($(k).getAttribute('aria-pressed') !== String(on)) $(k).setAttribute('aria-pressed', String(on))
      }
  }
}
