import type { Look } from '../../draw'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'

const shut = 1500
/** A hop on the TV: how high the slime is `s` ms after it jumped. */
const hop = (s: number, ms: number, high: number) => (s < ms ? -Math.round(high * Math.sin((s / ms) * Math.PI)) : 0)

export const look: Look = {
  piece,
  sprites: { src: sprites, at },
  draw({ t, still, lit, blue, since, answer, put, thing }) {
    for (let i = 0; i < 4; i++) {
      if (since(`picture-${i + 1}`) < 700) put(`bright${i}`)
      if (lit === `picture-${i + 1}`) thing(lit, `picture${i}`)
    }
    // Asleep; used, it stirs, opens one eye and sleeps on.
    const s = since('sleeper'), stir = answer('sleeper') < 320 ? (Math.floor(s / 80) % 2 ? 1 : -1) : 0
    thing('sleeper', s < shut && (still || s > 320) ? 'shroomPeek' : 'shroom', stir)
    if (s > shut) [3100, 4300].forEach((every, k) => {
      // Every Z rises, is gone for a moment and starts again.
      const p = (t % every) / every
      if (p < 0.85) put(`zed${k}`, Math.floor(p * 3), -Math.floor(p * 7))
    })
    if (lit === 'tv') thing('tv', 'tv')
    const used = since('tv')
    if (!blue) put('tvSlime', 0, still ? (used < 600 ? -5 : 0) : used < 900 ? hop(used % 450, 420, 6) : hop((t + 400) % 3400, 420, 3) * (t > 0 ? 1 : 0))
  },
  running({ t, still, since, put }) {
    const used = since('tv')
    put('xScreen')
    put('tvSlime', 0, still ? (used < 600 ? -5 : 0) : used < 900 ? hop(used % 450, 420, 6) : hop((t + 400) % 3400, 420, 3))
  },
}
