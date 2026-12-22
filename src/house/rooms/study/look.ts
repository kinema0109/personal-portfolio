import type { Look } from '../../draw'
import piece from './piece.png'
import shell from './shell.png'
import sprites from './sprites.png'
import at from './sprites.json'

export const look: Look = {
  layers: [[shell, 0, 0], [piece, 315, 0]],
  sprites: { src: sprites, at },
  draw({ t, since, thing }) {
    // Sparxie on the ladder: a rung up, a rung down; used, she scrambles to the top and back.
    const go = since('sparxie')
    let climb = Math.max(0, Math.min(1, ((t % 5200) / 1300) < 2 ? (t % 5200) / 700 : 1 - ((t % 5200) - 2600) / 700)) * 11
    if (go < 2600) climb = Math.max(climb, go < 500 ? (go / 500) * 38 : go < 1900 ? 38 : ((2600 - go) / 700) * 38)
    climb = Math.round(climb)
    thing('sparxie', 'sparxie', climb % 4 === 1 ? 1 : climb % 4 === 3 ? -1 : 0, -climb)
  },
}
