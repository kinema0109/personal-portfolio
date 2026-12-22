import type { Look } from '../../draw'
import { PALETTE } from '../../palette.ts'
import light from './light.png'
import piece from './piece.png'
import shell from './shell.png'
import sprites from './sprites.png'
import at from './sprites.json'

export const look: Look = {
  layers: [[shell, 0, 0], [piece, 0, 0]],
  light: { src: light, x: 0, y: 31, by: 'lamp' },
  sprites: { src: sprites, at },
  draw({ g, t, still, on, since, thing }) {
    thing('lamp', on('lamp') ? 'lampOn' : 'lampOff')
    const flinch = since('seer')
    const beat = Math.floor(t / 420) % 9
    if (flinch < 900) thing('seer', 'seer3', -2, flinch < 140 ? -4 : 0)
    else thing('seer', beat === 8 ? 'seer3' : `seer${[0, 1, 0, 1, 2, 1, 0, 2][beat]}`)
    if (flinch < 700 && !still) {
      // The brush slips: a few drops of paint fly and fall on the bench.
      const k = flinch / 1000
      PALETTE.paint.forEach((c, i) => {
        g.fillStyle = c
        g.fillRect(Math.round(137 + (i * 17 - 22) * k), Math.min(147, Math.round(136 - (70 + i * 9) * k + 240 * k * k)), 2, 2)
      })
    }
  },
}
