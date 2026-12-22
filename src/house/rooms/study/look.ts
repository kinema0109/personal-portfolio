import type { Look, Pen } from '../../draw'
import leads from './leads.json'
import light from './light.png'
import lamp from './light.json'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'
import { shake, sunAt } from './sun.ts'

/** Where the two suns come out, as in scripts/house/study.py. */
const FACE = { x: 61, y: 165 }, CAP = { x: 92, y: 192 }
/** True for the last `ms` of every `every`. */
const now = (t: number, every: number, ms: number) => t % every > every - ms

/** The line he adds with the laptop: 0 before it is typed. It stays until he adds it again. */
const typed = ({ since, still }: Pen) => { const s = since('study-laptop'); return s === Infinity ? 0 : still || s > 300 ? 17 : s > 180 ? 11 : 5 }
const cursor = ({ t }: Pen) => Math.floor(t / 530) % 2 === 0

export const look: Look = {
  piece,
  light: { src: light, by: 'study-lamp', lamp },
  sprites: { src: sprites, at },
  leads,
  draw(pen) {
    const { t, still, lit, on, blue, answer, put, thing, rim } = pen
    // Her plush is out while the small game is on, see game/show.ts.
    if (pen.home('sit')) put('sparkle')
    if (lit === 'sunflower') { rim('sunflower', 'plant'); rim('sunflower', 'flower', shake(answer('sunflower'))); put('plant') }
    put(now(t, 4300, 150) ? 'flowerBlink' : 'flower', shake(answer('sunflower')))
    const s = answer('sunshroom')
    if (lit === 'sunshroom') { rim('sunshroom', 'shroomPot'); rim('sunshroom', 'shroom', shake(s)); put('shroomPot') }
    put(s < 130 ? 'shroomFlash' : now(t + 1700, 5300, 150) ? 'shroomBlink' : 'shroom', shake(s))
    if (lit === 'fan') thing('fan', 'fan')
    put(!on('fan') ? 'fan_a' : still || t === 0 ? 'fanBoth' : Math.floor(t / 120) % 2 ? 'fan_b' : 'fan_a')
    if (lit === 'album') thing('album', 'album')
    const leaf = Math.floor(answer('album') / 140)
    if (leaf < 3) put(`leaf${leaf}`)
    if (lit === 'study-laptop') thing('study-laptop', 'studyLaptop')
    const n = typed(pen)
    if (n) put(n === 17 && !cursor(pen) ? 'lineOff' : `line${n}`)
    else if (!cursor(pen)) put('cursorOff')
    // The tower drifts between its two colours, as on the home page.
    if (t % 6000 >= 3000 && !blue) put('towerOther')
    if (lit === 'drawer') thing('drawer', 'drawer')
    const d = answer('drawer')
    if (d < 440) put(d < 110 || d > 330 ? 'drawer1' : 'drawer2')
    if (lit === 'study-lamp') thing('study-lamp', 'studyLamp')
    if (lit === 'study-pylon') thing('study-pylon', 'pylon')
  },
  over({ since, still, man, put, warm }) {
    for (const [id, from, name] of [['sunflower', FACE, 'sun'], ['sunshroom', CAP, 'small']] as const) {
      const sun = sunAt(since(id), from, man, still)
      if (sun && 'warm' in sun) warm(sun.warm)
      else if (sun) put(`${name}${sun.rays}`, sun.x - from.x, sun.y - from.y)
    }
  },
  running(pen) {
    const { t, put } = pen, n = typed(pen)
    put('pylon')
    put(t % 6000 >= 3000 ? 'towerOther' : 'xTower')
    put('xCode')
    if (n) put(`xLine${n}`)
    else if (cursor(pen)) put('xCursor')
  },
}
