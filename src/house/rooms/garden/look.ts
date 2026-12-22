import type { Look } from '../../draw'
import { shake, sunAt } from '../study/sun.ts'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'

/** The face of the left sunflower, as in scripts/house/garden.py. */
const FACE = { x: 171, y: 178 }
const out = (p: number) => 1 - (1 - p) ** 3
/** How far the neighbour is down behind his fence, `s` ms after he was greeted: quickly down, slowly up again. */
const HID = 42
const down = (s: number) => (s < 180 ? HID * out(s / 180) : s < 2000 ? HID : s < 2600 ? HID * (1 - out((s - 2000) / 600)) : 0)
/** The slime rests, hops on by four units, and turns back before the mailbox and before the bed. */
const WAY = [0, 4, 8, 12, 8, 4, 0, -4], REST = 1250, HOP = 450
function wander(t: number) {
  const n = Math.floor(t / (REST + HOP)), p = Math.max(0, (t % (REST + HOP)) - REST) / HOP
  const a = WAY[n % WAY.length], b = WAY[(n + 1) % WAY.length]
  return { dx: Math.round(a + (b - a) * p), dy: -Math.round(6 * Math.sin(p * Math.PI)) }
}

export const look: Look = {
  piece,
  sprites: { src: sprites, at },
  draw({ t, still, lit, since, answer, put, thing, rim }) {
    // Behind the fence: him, then the boards again, then his hands on top of them.
    const met = since('zombie'), dy = still ? (met < 2000 ? HID : 0) : Math.round(down(met)), sway = [0, 0, 1, 0, 0, -1][Math.floor(t / 1100) % 6]
    if (dy < HID - 1) thing('zombie', t % 4700 > 4540 ? 'zombieBlink' : 'zombie', dy ? 0 : sway, dy)
    if (dy && dy < HID - 1) put('hands', 0, dy)
    put('boards')
    if (!dy) put('hands')
    const s = shake(answer('sunflowers'))
    if (lit === 'sunflowers') { rim(lit, 'stems'); put('stems') }
    // One of them nods.
    thing('sunflowers', t % 6100 > 5950 ? 'flower0Blink' : 'flower0', s, (t + 900) % 3600 > 3000 ? 1 : 0)
    thing('sunflowers', (t + 2300) % 5700 > 5550 ? 'flower1Blink' : 'flower1', s)
    if (lit === 'mailbox') { rim(lit, 'flag0'); thing(lit, 'mailbox') }
    const f = answer('mailbox')
    put(f < 90 || (f >= 330 && f < 430) ? 'flag1' : f < 330 ? 'flag2' : 'flag0')
    const { dx, dy: small } = wander(t), leap = since('slime')
    const high = still ? (leap < 700 ? -16 : 0) : leap < 560 ? -Math.round(22 * Math.sin((leap / 560) * Math.PI)) : 0
    put('slimeShadow', dx)
    thing('slime', small || high ? 'slimeAir' : 'slime', dx, high || small)
    thing('parcel', 'parcel', 0, answer('parcel') < 180 ? -1 : 0)
  },
  over({ since, still, man, put, warm }) {
    const sun = sunAt(since('sunflowers'), FACE, man, still)
    if (sun && 'warm' in sun) warm(sun.warm)
    else if (sun) put(`sun${sun.rays}`, sun.x - FACE.x, sun.y - FACE.y)
  },
}
