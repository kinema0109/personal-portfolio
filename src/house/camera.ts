/** What the screen shows of the house: how large, and from where. No DOM here, so tests/house.test.ts can ask for every screen. */
import { FLOOR, HEIGHT, STOREY, top, WALLS, WORLD, type Lane } from './layout.ts'
import { spot } from './world.ts'

/** A screen shows at least this much of a room; a phone held upright follows him through it. */
const MIN_W = 165
const MIN_H = 250
/** The view of the whole house holds this: from the garden's near end past the outer wall, from the roof's edge to the lawn. */
export const ALL = { left: 260, right: 1592, top: -8, bottom: 526 }
/** Below this many CSS px a unit the whole house is a map: too small to point at things. */
const MAP = 0.75

/**
 * CSS px per unit (`scale`), canvas px per unit (`k`) and how much of the world that shows. Near by, a unit is a whole number
 * of device pixels. So is the whole house where that fills the screen to 85 %; elsewhere it is drawn at the next whole number
 * up and the browser shrinks it smoothly.
 */
export function fit(width: number, height: number, dpr: number, whole: boolean) {
  let px = Math.max(1, Math.floor(Math.min((width * dpr) / MIN_W, (height * dpr) / MIN_H))), k = 1
  if (whole) {
    const fits = Math.min((width * dpr) / (ALL.right - ALL.left), (height * dpr) / (ALL.bottom - ALL.top)), n = Math.floor(fits)
    if (n / fits >= 0.85) px = n
    else { px = fits; k = n + 1 }
  }
  const scale = px / dpr
  return { width, height, scale, k, w: Math.ceil(width / scale), h: Math.ceil(height / scale), whole, map: whole && scale < MAP }
}
export type Size = ReturnType<typeof fit>

/** Where the camera wants to be for a point of interest at `x`: never past the ends of the picture. */
export function aimX(x: number, { w, whole }: Size, still: boolean) {
  if (whole) {
    // It stands still until he walks farther out into the garden than it reaches.
    const base = Math.round((ALL.left + ALL.right - w) / 2)
    return Math.min(base, still ? (x - 40 < base ? 0 : base) : Math.max(0, x - 40))
  }
  // Out there on the right is nothing to see: the view ends with the outer edge of the last post.
  const span = WALLS.right - WORLD.from
  if (span <= w) return Math.round((span - w) / 2)
  if (still) {
    // Reduced motion, as he walks: fixed views side by side, and a cut from one to the next.
    // They overlap: a tap near the edge of one always leads on to the next, and what he stands at is in view with him.
    const step = (span - w) / Math.ceil((span - w) / (w - Math.min(96, w / 2)))
    return Math.round(Math.max(0, Math.min(span - w, Math.round((x - w / 2) / step) * step)))
  }
  return Math.max(0, Math.min(span - w, x - w / 2))
}
/** The same for the row he stands on: one storey, or both of them with as much roof as fits. */
export function aimY(row: number, { h, whole }: Size, still: boolean) {
  // With reduced motion the picture cuts to the upper floor when his head comes through it.
  if (whole) return Math.round(h > HEIGHT + 90 ? (HEIGHT - 90 - h) / 2 : Math.min(ALL.top, HEIGHT - h))
  const storey = still ? (row > FLOOR + 71 ? STOREY : 0) : row - FLOOR
  // A room's picture is 300 rows high. On an upright phone the room sits a little low, nearer the thumb.
  return storey + (300 - h) * (h > 300 ? 0.6 : 0.35)
}

/** What the robot's panel must not cover: the robot and the cabinet it flies to. */
const [px, py] = spot('probe').box, [cx, cy, cw, ch] = spot('cabinet').box
const STAGE = { left: px - 8, right: cx + cw + 8, top: py, bottom: cy + ch + 4 }
/** CSS px above the robot for the buttons, and for its box in the X-ray. */
const BUTTONS = 64
const BOX = 62
/** Below the panel, as in house.css. */
const MARGIN = 8
/** The height the panel may take. On an upright phone never less than its title, a row of requests and an answer of 80 px need. */
export const panelRoom = ({ width, height, scale }: Size, xray: boolean) => Math.max(width < 600 ? 208 : 150, height - (STAGE.bottom - STAGE.top) * scale - BUTTONS - MARGIN - (xray ? BOX : 0))
/** Moves the camera so that what matters lies above the panel, whose upper edge is at `edge` CSS px: the robot at work, or Thọ while he walks for it. */
export function abovePanel({ x, y }: { x: number; y: number }, { w, scale }: Size, edge: number, he: boolean, xray: boolean) {
  if (he) return { x, y: Math.max(y, STOREY + FLOOR + 8 - edge / scale) }
  return {
    x: Math.min(STAGE.left, Math.max(STAGE.right - w, x)),
    y: Math.max(STAGE.bottom - edge / scale, Math.min(y, STAGE.top - (BUTTONS + (xray ? BOX : 0)) / scale)),
  }
}

/** The floor a finger points at; over the garden there is only one. */
export const laneAt = (x: number, y: number): Lane => (y < STOREY && x > WALLS.left - 13 ? 'upper' : 'ground')
/** On the map: whether a finger is on the house or its garden and not in the sky. */
export const onHouse = (x: number, y: number) => x > WORLD.from && x < WALLS.right + 13 && y > (x > WALLS.left - 13 ? -60 : top('ground')) && y < HEIGHT + 40

/**
 * The lower number boxes of the X-ray side by side: each as near to its wish as it can be, on its machine's line, on screen
 * and clear of the next. One that finds no such place because its machine is at the edge of the screen is left out (null).
 */
export function inRow(boxes: readonly { line: number; want: number; w: number }[], width: number): (number | null)[] {
  const GAP = 8, INSET = 6
  const kept = boxes.map((b, i) => ({ ...b, i, at: 0 })).filter((b) => b.line > 0 && b.line < width)
  for (;;) {
    let from = GAP
    for (const b of kept) { b.at = Math.max(from, b.line - b.w + INSET, Math.min(b.want, b.line - INSET)); from = b.at + b.w + GAP }
    let to = width - GAP
    for (const b of [...kept].reverse()) { b.at = Math.min(b.at, b.line - INSET, to - b.w); to = b.at - GAP }
    if (kept.every((b) => b.at >= GAP && b.at <= b.line - 1 && b.at + b.w >= b.line + 1)) break
    const edge = (b: { line: number }) => Math.min(b.line, width - b.line)
    kept.splice(kept.reduce((least, b, i) => (edge(b) < edge(kept[least]) ? i : least), 0), 1)
  }
  return boxes.map((_, i) => kept.find((b) => b.i === i)?.at ?? null)
}
