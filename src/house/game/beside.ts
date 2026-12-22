export interface Rect { x: number; y: number; w: number; h: number }
const GAP = 6
export const apart = (a: Rect, b: Rect) => a.x + a.w + GAP <= b.x || b.x + b.w + GAP <= a.x || a.y + a.h + GAP <= b.y || b.y + b.h + GAP <= a.y

/** A box of its size for every place that is on the screen: under it, above it or at its side, whole within `area` and clear of what is `taken`; null where there is no such spot. */
export function beside(places: readonly Rect[], sizes: readonly (readonly [w: number, h: number])[], taken: readonly Rect[], area: Rect): (Rect | null)[] {
  const all = [...taken]
  return places.map((p, i) => {
    const [w, h] = sizes[i], right = area.x + area.w, foot = area.y + area.h
    if (p.x >= right || p.x + p.w <= area.x || p.y >= foot || p.y + p.h <= area.y) return null
    const x = Math.max(area.x, Math.min(right - w, p.x + p.w / 2 - w / 2)), under = p.y + p.h + GAP, over = p.y - h - GAP, step = h + GAP
    const spots = [[x, under], [x, over], [p.x + p.w + GAP, p.y + p.h / 2 - h / 2], [p.x - w - GAP, p.y + p.h / 2 - h / 2], [x, over - step], [x, under + step], [x, over - 2 * step]]
    for (const [bx, by] of spots) {
      const b = { x: Math.round(bx), y: Math.round(by), w, h }
      if (b.x < area.x || b.x + w > right || b.y < area.y || b.y + h > foot || !all.every((o) => apart(b, o))) continue
      all.push(b)
      return b
    }
    return null
  })
}
