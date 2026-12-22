import type { RefObject } from 'react'
import type { Size } from '../camera.ts'
import { beside, type Rect } from './beside.ts'
import { IDS, spotOf, type PlaceId } from './places.ts'

/** The X-ray's boxes for where Sparkle may hide: the odds of the draw that put her there. */
export function Odds({ odds, boxes }: { odds: Record<PlaceId, number> | null; boxes: RefObject<HTMLDivElement | null> }) {
  return <div className="house-odds" ref={boxes}>{odds && IDS.map((id) => <p key={id}>Sparkle? {Math.round(odds[id] * 100)}%</p>)}</div>
}

/** Once a frame. `edge`: the last CSS px above the robot's panel; `taken`: whatever else is written there. */
export function placeOdds(el: HTMLElement, view: { x: number; y: number }, { width, scale }: Size, edge: number, taken: readonly Rect[]) {
  const all = [...el.children] as HTMLElement[]
  if (!all.length) return
  const at = IDS.map((id) => { const [x, y, w, h] = spotOf(id).box; return { x: (x - view.x) * scale, y: (y - view.y) * scale, w: w * scale, h: h * scale } })
  const found = beside(at, all.map((p) => [p.offsetWidth, p.offsetHeight]), taken, { x: 8, y: 62, w: width - 16, h: edge - 70 })
  all.forEach((p, i) => {
    const b = found[i]
    p.style.visibility = b ? 'visible' : 'hidden'
    if (b) p.style.transform = `translate(${b.x}px, ${b.y}px)`
  })
}
