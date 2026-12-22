// The sheet on the easel: 96 x 72 units, ink two units wide, and how big a unit is on this screen. No DOM.
import type { Point, Stroke } from './guess.ts'

export const SHEET = { w: 96, h: 72 }
/** The whole corner with him and the easel; and on an upright phone the sheet, the ledge and the strip of wall he looks over it from. */
export const CORNER = { w: 210, h: 130 }
export const UPRIGHT = { w: 96, h: 128, wall: 50 }
export const INK = '#3a3f58'

export interface Fit { upright: boolean; /** CSS px a unit; a whole number of device pixels. */ unit: number }

/** The biggest whole number of device pixels a unit at which the picture, the bars, both buttons and the bar with Close fit the screen. */
export function fit(width: number, height: number, dpr: number): Fit {
  const upright = width < 600, low = !upright && height < 500, box = upright ? UPRIGHT : CORNER
  // What stands beside or below the picture and must be on the screen with it.
  const wide = width - 28 - (low ? 285 : 0), high = height - 28 - (low ? 24 : upright ? 191 : 256)
  return { upright, unit: Math.max(1, Math.floor(Math.min(wide / box.w, high / box.h) * dpr + 1e-6)) / dpr }
}

/** Every unit a stroke inks from one point to the next, as the left and top of a dot of 2 x 2. */
export function ink([x0, y0]: Point, [x1, y1]: Point, dot: (x: number, y: number) => void) {
  let x = Math.round(x0) - 1, y = Math.round(y0) - 1
  const tx = Math.round(x1) - 1, ty = Math.round(y1) - 1, dx = Math.abs(tx - x), dy = -Math.abs(ty - y), sx = x < tx ? 1 : -1, sy = y < ty ? 1 : -1
  for (let e = dx + dy; ;) {
    dot(x, y)
    if (x === tx && y === ty) return
    const twice = 2 * e
    if (twice >= dy) { e += dy; x += sx }
    if (twice <= dx) { e += dx; y += sy }
  }
}

/** A drawing of the data set, flat [x, y, x, y ...] a stroke, in the middle of the sheet with some air round it. */
export function onSheet(flat: readonly (readonly number[])[]): Stroke[] {
  const xs = flat.flatMap((s) => s.filter((_, i) => i % 2 === 0)), ys = flat.flatMap((s) => s.filter((_, i) => i % 2 === 1))
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = Math.min(78 / Math.max(w, 1), 58 / Math.max(h, 1))
  return flat.map((s) => Array.from({ length: s.length / 2 }, (_, i) => [(s[2 * i] - x0 - w / 2) * k + SHEET.w / 2, (s[2 * i + 1] - y0 - h / 2) * k + SHEET.h / 2] as const))
}

/** The strokes as far as they are drawn after `share` of all their ink. */
export function upTo(strokes: readonly Stroke[], share: number): Stroke[] {
  if (share >= 1) return [...strokes]
  const long = (s: Stroke) => s.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0)
  let left = share * strokes.reduce((a, s) => a + long(s), 0)
  const out: Stroke[] = []
  for (const s of strokes) {
    const done: Point[] = [s[0]]
    for (let i = 1; i < s.length && left > 0; i++) {
      const [x, y] = s[i - 1], d = Math.hypot(s[i][0] - x, s[i][1] - y), f = d > left ? left / d : 1
      done.push([x + (s[i][0] - x) * f, y + (s[i][1] - y) * f])
      left -= d
    }
    out.push(done)
    if (left <= 0) break
  }
  return out
}
