import { TRIP, type Drawer } from '../../robot.ts'

/** Where the robot hovers, and the first drawer and the step from one to the next, as PROBE and `cabinet` in scripts/house/workshop.py. */
export const HOME = { x: 351, y: 84 }
const FIRST = { x: 411, y: 157, across: 26, down: 17 }
/** The robot over a drawer: its card hangs in the middle of the opening. */
const over = (n: number) => ({ x: FIRST.x + (n % 2) * FIRST.across - 3, y: FIRST.y + Math.floor(n / 2) * FIRST.down - 33 })
const ease = (p: number) => { const q = Math.max(0, Math.min(1, p)); return q < 0.5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2 }

/** Where the robot is while it fetches from a drawer: there facing right with empty beams, back facing left with a card. It is moved in whole units, never turned. */
export function flight({ open, since, trip }: Drawer, now: number) {
  const ms = now - since
  if (!trip || ms >= TRIP.back) return { ...HOME, right: false, card: true }
  const to = over(open), p = ms < TRIP.take ? ease(ms / TRIP.there) : 1 - ease((ms - TRIP.take) / (TRIP.back - TRIP.take))
  return { x: Math.round(HOME.x + (to.x - HOME.x) * p), y: Math.round(HOME.y + (to.y - HOME.y) * p), right: ms < TRIP.take, card: ms >= TRIP.take }
}
/** The sprites of the drawers that are not shut, back to front. */
export function drawers({ open, was, since, trip }: Drawer, now: number): string[] {
  const HALF = 70, ms = now - since, start = trip ? TRIP.there : 0
  if (!trip || ms >= start + HALF) return [`drawer${open}`]
  return ms >= start ? [`drawer${open}half`] : ms < HALF ? [`drawer${was}half`] : []
}
