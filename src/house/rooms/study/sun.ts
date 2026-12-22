/**
 * A plant throws a sun, as on the home page: out of its face in an arc, then into Thọ, who takes it up with a warm flash.
 * Used by the study and the garden. All in the room's own units.
 */
interface Point { x: number; y: number }
/** Ms: when the sun leaves the plant, how long the arc and the way into him take, and how long he is warm. */
const LEAVE = 120, ARC = 620, TAKE = 460, WARM = 300

export type Throw = { x: number; y: number; rays: 0 | 1 } | { warm: number } | null

/** `s`: ms since the plant was shaken; `man`: the middle of his chest. With reduced motion the sun only shows above the plant for a moment. */
export function sunAt(s: number, from: Point, man: Point, still: boolean): Throw {
  if (still) return s < 900 ? { x: from.x, y: from.y - 26, rays: 0 } : null
  const u = s - LEAVE
  if (u < 0 || u >= ARC + TAKE + WARM) return null
  if (u >= ARC + TAKE) return { warm: u < ARC + TAKE + WARM / 2 ? 0.5 : 0.25 }
  const rays = Math.floor(s / 350) % 2 ? 1 : 0
  // The arc ends a third of the way to him, as high as it began.
  const rest = { x: from.x + (man.x - from.x) * 0.35, y: from.y }
  if (u < ARC) { const p = u / ARC; return { x: Math.round(from.x + (rest.x - from.x) * p), y: Math.round(from.y - 26 * 4 * p * (1 - p)), rays } }
  const p = ((u - ARC) / TAKE) ** 2
  return { x: Math.round(rest.x + (man.x - rest.x) * p), y: Math.round(rest.y + (man.y - rest.y) * p), rays }
}
/** Units the plant's head is shaken by. */
export const shake = (s: number) => (s < 360 ? (Math.floor(s / 90) % 2 ? 1 : -1) : 0)
