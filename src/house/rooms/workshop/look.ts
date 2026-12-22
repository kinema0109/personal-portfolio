import type { Look } from '../../draw'
import leads from './leads.json'
import light from './light.png'
import lamp from './light.json'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'

/** The Seer paints: the brush dabs, he leans in and out, the tip of his tail moves. At rest he is as in the approved picture. */
const BEAT = 380
const LOOP = ['seer', 'seerDab', 'seer', 'seerDab', 'seer', 'seerNod', 'seerNodDab', 'seerNod', 'seerNodDab', 'seerNod', 'seer', 'seerTail', 'seerTail', 'seer']

export const look: Look = {
  piece,
  light: { src: light, by: 'lamp', lamp },
  sprites: { src: sprites, at },
  leads,
  draw({ t, still, lit, since, put, thing }) {
    // The printer's head runs along its beam and back, four units to each side.
    put('head', Math.round(4 * (1 - Math.abs(4 * ((t / 3600 + 0.25) % 1) - 2))))
    // One light a drive, each with its own pace, so they never blink together.
    for (let i = 0; i < 5; i++) if ((t + i * 430) % (2700 + i * 370) > 2150) put(`drive${i}`)
    put('seerFeet')
    if (lit === 'lamp') thing('lamp', 'lamp')
    const flinch = still ? Infinity : since('seer')
    const beat = Math.floor(t / BEAT) % LOOP.length
    if (flinch < 900) thing('seer', 'seerFlinch', flinch < 160 ? -2 : -1)
    else thing('seer', beat === 10 && t % BEAT < 150 ? 'seerBlink' : LOOP[beat])
    put(Math.floor(t / 900) % 2 ? 'robotUp' : 'robot')
  },
}
