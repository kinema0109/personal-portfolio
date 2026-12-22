/**
 * The line of his working life runs from the hall through the floor to the landing. Now and then a packet of light climbs it.
 * Its corners are those in scripts/house/hall.py (FOOT, D, END) and landing.py (line_up).
 */
const PERIOD = 15000, START = 3000, SPEED = 45
/** Length of the line in the hall, and what of it lies hidden in the floor. */
const HALL = 163, HIDDEN = 109
/** Where the starts sit on it: the packet passes behind their nodes. */
const NODES = [0, 40, 74, 108]
const BITS = [0, 2, 4, 6]

const s = (t: number) => (((t % PERIOD) - START) / 1000) * SPEED
/** Each bit of the packet in the hall, its head first, counted from the foot of the line. */
export const climbing = (t: number) => BITS.map((b) => s(t) - b).filter((d) => d > 0 && d < HALL && !NODES.some((n) => Math.abs(d - n) < 5))
  .map((d) => { const i = Math.round((d / HALL) * 127); return [Math.round(206 - (103.23 * i) / 127) - 206, Math.round(147 - (126.18 * i) / 127) - 147] as const })
/** The same upstairs, counted from where the line comes out of the floor: up, round the bend, and along to the ring. */
export const arriving = (t: number) => BITS.map((b) => s(t) - b - HALL - HIDDEN).filter((d) => d > 0 && d < 74 + 20 + 58)
  .map((d) => (d < 74 ? [0, -Math.round(d)] : d < 94 ? [Math.round((d - 74) * 0.7), -74 - Math.round((d - 74) * 0.7)] : [14 + Math.round(d - 94), -88]) as [number, number])
