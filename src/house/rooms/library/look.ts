import { PROJECTS } from '../../../content/projects.ts'
import type { Look, Pen } from '../../draw'
import light from './light.png'
import lamp from './light.json'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'

/** The line he adds at the terminal: 0 before it is typed. It stays until he adds it again. */
const typed = ({ since, still }: Pen) => { const s = since('terminal'); return s === Infinity ? 0 : still || s > 300 ? 16 : s > 180 ? 10 : 5 }
const cursor = ({ t }: Pen) => Math.floor(t / 600) % 2 === 0

export const look: Look = {
  piece,
  light: { src: light, by: 'library-lamp', lamp },
  sprites: { src: sprites, at },
  draw(pen) {
    const { lit, answer, put, thing } = pen
    if (lit === 'terminal') thing('terminal', 'terminal')
    const n = typed(pen)
    if (n) put(n === 16 && !cursor(pen) ? 'typedOff' : `typed${n}`)
    else if (!cursor(pen)) put('cursorOff')
    // The volume he takes comes out of its row by two units and goes back.
    for (const { id } of PROJECTS) { const s = answer(`vol-${id}`); thing(`vol-${id}`, `vol-${id}`, 0, s < 70 || (s >= 520 && s < 600) ? 1 : s < 520 ? 2 : 0) }
    if (lit === 'library-lamp') thing('library-lamp', 'libraryLamp')
  },
  running(pen) {
    const n = typed(pen)
    pen.put('xText')
    if (n) pen.put(`xTyped${n}`)
    else if (cursor(pen)) pen.put('xCursor')
  },
}
