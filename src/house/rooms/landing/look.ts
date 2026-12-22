import type { Look, Pen } from '../../draw'
import { arriving } from '../hall/history.ts'
import light from './light.png'
import lamp from './light.json'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'

const packet = ({ t, put }: Pen) => arriving(t).forEach(([dx, dy], i) => put(i ? 'sparkTail' : 'spark', dx, dy))
/** The three dots after NOW come one after another, then stay a while. */
const dots = (t: number) => { const c = t % 4200; return c < 2000 ? 3 : c < 2400 ? 0 : c < 2900 ? 1 : c < 3400 ? 2 : 3 }
function history(pen: Pen) {
  const { t, answer, put, thing } = pen, s = answer('now')
  packet(pen)
  for (let k = 0; k < dots(t); k++) put(`dot${k}`)
  // It closes once and is open again: this is not finished.
  thing('now', s < 100 || (s >= 360 && s < 450) ? 'ring1' : s < 360 ? 'ring2' : 'ring')
}
/** Each light at its own pace; used, a brighter one runs through them twice. */
function lights({ t, still, since, put }: Pen) {
  const s = since('router')
  for (let i = 0; i < 3; i++) {
    if (still ? s < 700 : s < 660 && Math.floor(s / 110) % 3 === i) put(`bright${i}`)
    else put((t + i * 310) % (1900 + i * 470) > 1700 + i * 470 ? `off${i}` : `light${i}`)
  }
}

export const look: Look = {
  piece,
  light: { src: light, by: 'landing-lamp', lamp },
  sprites: { src: sprites, at },
  draw(pen) {
    const { lit, blue, thing } = pen
    if (lit === 'now') thing('now', 'now')
    if (!blue) history(pen)
    if (lit === 'router') thing('router', 'router')
    if (!blue) lights(pen)
    if (lit === 'landing-lamp') thing('landing-lamp', 'landingLamp')
  },
  running(pen) {
    pen.put('xLine')
    history(pen)
    lights(pen)
  },
}
