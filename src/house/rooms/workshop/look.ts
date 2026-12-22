import type { Look, Pen } from '../../draw'
import { drawers, flight, HOME } from './flight.ts'
import leads from './leads.json'
import light from './light.png'
import lamp from './light.json'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'

/** The Seer paints: the brush dabs, he leans in and out, the tip of his tail moves. At rest he is as in the approved picture. */
const BEAT = 380
const LOOP = ['seer', 'seerDab', 'seer', 'seerDab', 'seer', 'seerNod', 'seerNodDab', 'seerNod', 'seerNodDab', 'seerNod', 'seer', 'seerTail', 'seerTail', 'seer']

/** The printer's head runs along its beam and back, four units to each side; used, it runs the whole beam once. */
function head({ t, answer }: Pen) {
  const s = answer('printer')
  return Math.round(4 * (1 - Math.abs(4 * ((t / 3600 + 0.25) % 1) - 2)) + (s < 440 ? 9 * Math.sin((s / 440) * 2 * Math.PI) : 0))
}
/** One light a drive, each with its own pace, so they never blink together; used, all go out and come on one after another. */
function dark({ t, answer }: Pen, i: number) {
  return answer('rack') < 70 * (i + 1) || (t + i * 430) % (2700 + i * 370) > 2150
}
/** The line of code he adds with the laptop, a part of it at first. It stays until he adds it again. */
function line({ still, since }: Pen) {
  const s = since('laptop')
  return s === Infinity ? 0 : still || s > 300 ? 17 : s > 180 ? 11 : 5
}
/** What stands on the two shelves until the small game takes it. */
const SHELVES = ['grey0', 'grey1', 'grey2', 'grey3', 'grey4', 'pot-red', 'pot-orange', 'pot-yellow', 'pot-green', 'pot-blue']
/** The robot, in either direction, with what its beams add to the wall behind it. */
function robot({ t, drawer, now, answer, thing, add }: Pen) {
  const { x, y, right, card } = flight(drawer, now)
  const dx = x - HOME.x, dy = y - HOME.y - (Math.floor(t / 900) % 2) + (answer('probe') < 240 ? 1 : 0)
  const way = right ? 'Right' : ''
  if (card) add(`glow${way}`, dx, dy)
  thing('probe', `robot${way}${card ? 'Card' : ''}`, dx, dy)
}

export const look: Look = {
  piece,
  light: { src: light, by: 'lamp', lamp },
  sprites: { src: sprites, at },
  leads,
  draw(pen) {
    const { t, still, lit, on, blue, drawer, now, since, answer, put, thing, rim, home } = pen
    for (const n of SHELVES) if (home(n)) put(n)
    if (lit === 'boxes') { rim('boxes', 'boxes'); rim('boxes', 'parcel'); put('boxes') }
    put('parcel', 0, answer('boxes') < 180 ? -1 : 0)
    for (const id of ['printer', 'laptop', 'rack', 'lamp', 'pylon']) if (lit === id) thing(id, id)
    put('head', head(pen))
    for (let i = 0; i < 5; i++) if (dark(pen, i)) put(`drive${i}`)
    if (line(pen)) put(`line${line(pen)}`)
    // The drawer that stands open slides shut and open again when he uses the cabinet himself.
    const s = answer('cabinet')
    const pulled = s < 80 || (s >= 260 && s < 340) ? [`drawer${drawer.open}half`] : s < 260 ? [] : drawers(drawer, now)
    if (lit === 'cabinet') { rim('cabinet', 'cabinet'); for (const n of pulled) rim('cabinet', n); put('cabinet') }
    for (const n of pulled) put(n)
    put('seerFeet')
    const flinch = still ? Infinity : since('seer')
    const beat = Math.floor(t / BEAT) % LOOP.length
    if (flinch < 900) thing('seer', 'seerFlinch', flinch < 160 ? -2 : -1)
    // Without the lamp he cannot paint; he waits and blinks.
    else thing('seer', beat === 10 && t % BEAT < 150 ? 'seerBlink' : on('lamp') ? LOOP[beat] : 'seer')
    if (!blue) robot(pen)
  },
  running(pen) {
    const { put } = pen
    for (const n of ['pylon', 'xRest', 'xDisplay', 'xRack', 'xCode']) put(n)
    put('xTip', head(pen))
    for (let i = 0; i < 5; i++) if (!dark(pen, i)) put(`xDrive${i}`)
    if (line(pen)) put(`xLine${line(pen)}`)
    robot(pen)
  },
}
