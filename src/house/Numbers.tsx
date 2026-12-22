import type { RefObject } from 'react'
import { build, buildDay } from './build'
import { inRow, type Size } from './camera.ts'
import { place, PLACES, STOREY } from './layout.ts'
import type { Entry } from './robot.ts'
import type { Rect } from './game/beside.ts'

/** Where the lines of the boxes meet their machines, and where the box wants its middle, in the workshop's units. */
const LOWER = [{ x: 90, y: 210, mid: 74 }, { x: 222, y: 216, mid: 214 }, { x: 350, y: 202, mid: 334 }, { x: 398, y: 216, mid: 411 }]
/** The row the lower boxes begin at. */
const ROW = 229
/** Between the robot and its box, in CSS px: room for the robot's label. */
const ABOVE = 40

/** The X-ray's numbers, each measured or counted by the page itself. `placeNumbers` puts them where they belong. */
export function Numbers({ last, drawing, rooms, fps, boxes }: { last: Entry | undefined; drawing: string | null; rooms: number; fps: RefObject<HTMLElement | null>; boxes: RefObject<HTMLDivElement | null> }) {
  return (
    <div className="house-numbers" ref={boxes}>
      <p><i />{last ? <>{last.call}{last.line && <b>{last.short}, {last.time}</b>}</> : 'no call yet'}</p>
      <p><i />{build.commit ? <>build {build.commit}<b>{buildDay}</b></> : <>build <b className="is-inline">{buildDay}</b></>}</p>
      <p><i />{drawing ? <>last drawing: <b className="is-inline is-guess">{drawing}</b></> : 'no drawing yet'}</p>
      <p><i /><b className="is-inline">{rooms} of {PLACES.length}</b> rooms loaded</p>
      <p><i />page <b className="is-inline" ref={fps} /></p>
    </div>
  )
}

/** Once a frame: every box on screen, none over another, each with its line; `edge` is the last CSS px above the robot's panel, `robot` the robot's middle and top in world units. Returns where they are. */
export function placeNumbers(el: HTMLElement, view: { x: number; y: number }, { width, scale }: Size, edge: number, robot: { x: number; y: number }, counted: boolean) {
  const all = [...el.children] as HTMLElement[]
  // Read everything first: writing in between would lay the page out again for each box.
  const sizes = all.map((b) => [b.offsetWidth, b.offsetHeight]), placed: Rect[] = []
  const show = (i: number, at: { x: number; y: number } | null, line = 0, from = 0, to = 0) => {
    all[i].style.visibility = at ? 'visible' : 'hidden'
    if (!at) return
    placed.push({ ...at, w: sizes[i][0], h: sizes[i][1] })
    all[i].style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`
    ;(all[i].firstElementChild as HTMLElement).style.transform = `translate(${Math.round(line - at.x) - 1}px, ${Math.round(from - at.y)}px) scaleY(${Math.max(0, Math.round(to - from))})`
  }
  const sx = (x: number) => (x - view.x) * scale, sy = (y: number) => (y - view.y) * scale

  const [w, h] = sizes[0], rx = sx(robot.x), ry = sy(robot.y)
  const y = Math.max(62, ry - ABOVE - h)
  show(0, rx > 0 && rx < width && ry > y + h && ry < edge ? { x: Math.max(8, Math.min(width - 8 - w, rx + 9 * scale - w / 2)), y } : null, rx, y + h, ry)

  const { x: room } = place('workshop')
  const lefts = inRow(LOWER.map(({ x, mid }, i) => ({ line: sx(room + x), want: sx(room + mid) - sizes[i + 1][0] / 2, w: sizes[i + 1][0] })), width)
  LOWER.forEach((m, i) => {
    const left = lefts[i], up = sy(STOREY + m.y), at = sy(STOREY + ROW)
    // The robot's panel takes their place.
    show(i + 1, left !== null && up > 0 && at + sizes[i + 1][1] + 8 <= edge && (i < 3 || counted) ? { x: left, y: at } : null, sx(room + m.x), up, at)
  })
  return placed
}
