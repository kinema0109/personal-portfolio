import type { Look, Pen } from '../../draw'
import { climbing } from './history.ts'
import piece from './piece.png'
import sprites from './sprites.png'
import at from './sprites.json'
import { things } from './things.ts'

const YEARS = things.filter((t) => t.id.startsWith('start-')).map((t) => t.id.slice(6))
const PROJECTS = things.filter((t) => t.id.startsWith('hall-')).map((t) => t.id.slice(5))

/** What he has just used lights up: a node and then its plaque, or a branch. Light is no movement, so also with reduced motion. */
function answers({ since, put }: Pen, plaques: boolean) {
  for (const y of YEARS) {
    const s = since(`start-${y}`)
    if (s < 900) put(`node-${y}`)
    if (plaques && s > 180 && s < 900) put(`plaque-${y}`)
  }
  for (const p of PROJECTS) if (since(`hall-${p}`) < 900) put(`bright-${p}`)
}
const packet = ({ t, put }: Pen) => climbing(t).forEach(([dx, dy], i) => put(i ? 'sparkTail' : 'spark', dx, dy))

export const look: Look = {
  piece,
  sprites: { src: sprites, at },
  draw(pen) {
    if (!pen.blue) packet(pen)
    for (const y of YEARS) if (pen.lit === `start-${y}`) pen.thing(`start-${y}`, `start-${y}`)
    for (const p of PROJECTS) if (pen.lit === `hall-${p}`) pen.thing(`hall-${p}`, `branch-${p}`)
    answers(pen, true)
  },
  running(pen) {
    pen.put('xHistory')
    packet(pen)
    answers(pen, false)
  },
}
