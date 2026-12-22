/**
 * Who took the paint? One state and one step a frame, after the house's own `step`. The game never moves Thọ and never opens
 * anything: it puts Sparkle into `world.guest` while she can be used, and speaks. No DOM and no pictures here; what is to be
 * seen is in show.ts. The rules: docs/PIXEL_HOUSE_TRIAL.md.
 */
import { FLOOR, place, PLACES, STAIRS, stairY, top, WALK, type Lane, type RoomId } from '../layout.ts'
import { goUse, moving, rowOf, speak, walkTo, type World } from '../world.ts'
import { draw, learn, odds, usual, type Notes } from './learn.ts'
import { BESIDE, DOUBLE, guestAt, hide, HIDES, HOME, IDS, LINES, SEER, SPARKLE, spotOf, type PlaceId } from './places.ts'

export const COLOURS = ['red', 'orange', 'yellow', 'green', 'blue'] as const
export type Colour = (typeof COLOURS)[number]
/** What the camera shows, in world units. */
export interface View { x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }
type On = Lane | 'stairs'

/** All times in ms. */
export const T = {
  /** Nobody touches anything for so long after the first picture: she comes by herself. */
  alone: 2500,
  /** The theft: she looks over the pots, they jump one after another, she waits a moment. */
  peek: 700, next: 160, up: 300, wait: 250,
  /** The first two when he has set off already: running, he is out of the held picture after a second. */
  haste: { peek: 280, next: 100 },
  /** Down from a shelf or out of a disguise. */
  leap: 420,
  /** Caught: the disguise falls, her line; at home: she grins. */
  caught: 700, bow: 600, grin: 900,
  /** With reduced motion she only stands at the edge of the view. */
  edge: 1200,
  /** Her place is on the screen: so long she waits for it to leave. */
  away: 6000,
  bored: 70000,
  /** One pot to the shelf, then the Seer's brush, then the next pot. */
  home: 500, paint: 700, painted: 1150,
  /** The figures jump down one after another. */
  file: 220,
  hop: 150, puff: 260,
}
/** Her speed on a floor and on the stairs, units a second: faster than he runs. */
const FAST = { floor: 150, stairs: 80 }
/** Between two marks of her feet; the last one is 156 units off. */
export const MARK = 12
/** How far behind Thọ the first of the row comes, and the others behind it. */
const ROW = { pots: [22, 12], figures: [24, 17] } as const
/** She sees him look at a place from this near, after so long; her eyes follow him from `eyes`. */
const LOOK = { near: 40, ms: 250 }
export const EYES = 50
/** What the double keeps between them, as far as the screen is wide enough to show both. */
const GAP = { most: 150, share: 0.36, walk: 50 }

/** Her stand on the paint shelf and where the pots and figures stand on theirs. */
const shop = place('workshop')
export const SHELF: Point = { x: shop.x + 412, y: top('ground') + 86 }
export const potHome = (i: number): Point => ({ x: shop.x + 389 + 11 * i, y: SHELF.y })
export const figureHome = (i: number): Point => ({ x: shop.x + 145 + 16 * i, y: top('ground') + 112 })
/** The whole paint shelf is on the screen, with room for her and five pots above it. */
const shelfIn = (v: View) => v.x <= shop.x + 382 && v.x + v.w >= shop.x + 443 && v.y <= SHELF.y - 64 && v.y + v.h >= SHELF.y
/** The camera with her has her a little right of its middle; a held picture is let go when he is this near to its edge. */
const EYE = { ahead: 12, edge: 30 }
export const eyeX = (g: Game) => g.her.x - EYE.ahead
const SEER_X = SEER.box[0] + SEER.box[2] / 2

/** A way in legs, each on one floor or on the stairs. */
interface Leg { lane: On; from: number; to: number }
const rowAt = (lane: On, x: number) => (lane === 'stairs' ? stairY(x) : top(lane) + FLOOR)
const END: Record<Lane, number> = { ground: STAIRS.foot, upper: STAIRS.top }
/** Towards `goal` and past it to the end of its floor: she stops where nobody sees her. */
function pathTo(lane: Lane, x: number, goal: { x: number; lane: Lane }): Leg[] {
  const last = (from: number): Leg => ({ lane: goal.lane, from, to: goal.x < from ? WALK[goal.lane].min : WALK[goal.lane].max })
  if (goal.lane === lane) return [last(x)]
  return [{ lane, from: x, to: END[lane] }, { lane: 'stairs', from: END[lane], to: END[goal.lane] }, last(END[goal.lane])]
}
/** Where she is after `went` units, and whether the way ends there. */
export function along(path: readonly Leg[], went: number): Point & { lane: On; face: 1 | -1; end: boolean } {
  let left = went
  for (const [i, { lane, from, to }] of path.entries()) {
    const long = Math.abs(to - from), end = i === path.length - 1
    if (left <= long && !(left === long && !end) || end) {
      const x = from + Math.sign(to - from) * Math.min(left, long)
      return { x, y: rowAt(lane, x), lane, face: to < from ? -1 : 1, end: end && left >= long }
    }
    left -= long
  }
  throw new Error('a way without legs')
}

/** `s`: where in the row it stands, as the distance he had walked there. `hop`: on its way from `from` since then, for `ms`. */
export interface Mover { where: 'shelf' | 'head' | 'row'; s: number; hop: { from: Point; since: number; ms: number } | null }
export interface Pot extends Mover { landed: number }
export interface Figure extends Mover { painted: boolean; since: number }

/** before: the plush sits in its cabinet · theft · leap: down to the floor · run · edge: instead of both with reduced motion ·
 *  away: out of sight · hidden: in a place or as the double · caught · home: on her shelf · again: a new round begins */
export type Phase = 'before' | 'theft' | 'leap' | 'run' | 'edge' | 'away' | 'hidden' | 'caught' | 'home' | 'again'
export interface Game {
  notes: Notes
  random: () => number
  now: number
  phase: Phase
  since: number
  /** Where she sits or was just found, and where she is going. */
  place: PlaceId | 'double' | null
  next: PlaceId | 'double' | 'home' | null
  /** Of this round: how often she was found, how often she came out by herself, where she has been. */
  found: number
  outs: number
  used: PlaceId[]
  /** The odds of the last draw. */
  odds: Record<PlaceId, number> | null
  search: { order: PlaceId[]; near: Partial<Record<PlaceId, number>>; stale: PlaceId[] }
  bored: number
  /** Where she stands or runs. */
  her: Point & { lane: On; face: 1 | -1 }
  leap: Point | null
  /** `lost`: after so many units without being seen she is gone; far off she first runs until the view shows her. */
  run: { path: Leg[]; went: number; seen: boolean; lost: number } | null
  marks: (Point & { colour: Colour })[]
  /** The second Thọ, as the part of the world he is drawn from. */
  twin: Pick<World, 'x' | 'face' | 'mode' | 'walked' | 'since'> & { lane: Lane } | null
  pots: Pot[]
  figures: Figure[]
  /** Pots and figures behind him, the nearest first. */
  row: number[]
  brush: { pot: number; since: number } | null
  march: number | null
  puffs: (Point & { since: number })[]
  trail: (Point & { d: number })[]
  /** When she took the pots: the Seer flinches. */
  flinch: number
  /** During the theft the camera goes with her, or holds the picture he set off in; else (null) it is with him. */
  eye: 'her' | 'held' | null
  /** Her pace at the theft. */
  pace: { peek: number; next: number }
  /** How often she was used, and where he was, at the last frame. */
  touched: number
  him: { x: number; lane: On }
}

const shelved = () => ({ where: 'shelf' as const, s: 0, hop: null })
export const newGame = (notes: Notes, random: () => number = Math.random): Game => ({
  notes, random, now: 0, phase: notes.painted ? 'home' : 'before', since: 0, place: null, next: null, found: 0, outs: 0, used: [], odds: null,
  search: { order: [], near: {}, stale: [] }, bored: 0, her: { ...SHELF, lane: 'ground', face: -1 }, leap: null, run: null, marks: [], twin: null,
  pots: COLOURS.map(() => ({ ...shelved(), landed: -1e9 })), figures: COLOURS.map(() => ({ ...shelved(), painted: notes.painted, since: -1e9 })),
  row: [], brush: null, march: null, puffs: [], trail: [], flinch: -1e9, eye: null, pace: T, touched: 0, him: { x: 0, lane: 'ground' },
})
/** For the X-ray: the odds that put her where she is, while she hides. */
export const oddsNow = (g: Game) => (g.phase === 'hidden' && g.place !== 'double' ? g.odds : null)

const enter = (g: Game, phase: Phase) => { g.phase = phase; g.since = g.now }
const puff = (g: Game, { x, y }: Point) => g.puffs.push({ x: Math.round(x), y: Math.round(y), since: g.now })
/** Pots on her head, from the lowest to the top one. */
export const tower = (g: Game) => g.pots.flatMap((p, i) => (p.where === 'head' ? [i] : []))

/** The rooms he is in: on the stairs both that they join. */
const roomsOf = ({ lane, x }: { lane: On; x: number }): RoomId[] =>
  lane === 'stairs' ? ['hall', 'landing'] : PLACES.filter((p) => p.lane === lane && x >= p.x && x < p.x + p.w).map((p) => p.id)
const NEXT_DOOR: Record<RoomId, readonly RoomId[]> = {
  garden: ['study'], study: ['garden', 'hall'], hall: ['study', 'workshop', 'landing'], workshop: ['hall'], gallery: ['landing'], landing: ['gallery', 'library', 'hall'], library: ['landing'],
}
/** For the very first draw of a new visitor, so that the first find comes soon. */
const SOON: readonly RoomId[] = ['hall', 'study', 'garden']

/** Draws her next place: not where she was in this round, not in the room he is in or the one he has just found her in. */
function pick(g: Game, w: World, only?: readonly RoomId[]) {
  const last = g.found > 0 && g.place && g.place !== 'double' ? [hide(g.place).room] : []
  const no = [...roomsOf(w), ...last]
  const open = IDS.filter((id) => !g.used.includes(id) && !no.includes(hide(id).room))
  const some = only ? open.filter((id) => only.includes(hide(id).room)) : []
  g.odds = odds(g.notes, some.length ? some : open)
  g.next = draw(g.odds, g.random)
}
/** Where a way to her next place leads. */
function aim(g: Game, w: World): { x: number; lane: Lane } {

  if (g.next === 'double') return { x: w.lane === 'upper' ? w.x + sideOf(g, w).side * 400 : STAIRS.top - 100, lane: 'upper' }
  const { at, lane } = spotOf(g.next as PlaceId)
  return { x: at, lane }
}
const room = (x: number) => x > WALK.upper.min && x < WALK.upper.max
/** The side of the view from which the double comes, where there is floor beyond its edge; else the longer side, and in sight. */
function sideOf(g: Game, w: World, view: View = { x: w.x - 100, y: 0, w: 200, h: 0 }) {
  const edges = ([-1, 1] as const).map((side) => ({ side, x: side < 0 ? view.x - 14 : view.x + view.w + 14 }))
  const open = edges.filter((e) => room(e.x) && Math.sign(e.x - w.x) === e.side)
  if (open.length) return { ...(open.find((e) => e.side === g.her.face) ?? open[0]), seen: false }
  const side = w.x - WALK.upper.min > WALK.upper.max - w.x ? -1 : 1
  return { side, x: w.x + side * gapOf(view), seen: true }
}
const gapOf = (view: View) => Math.max(60, Math.min(GAP.most, Math.round(view.w * GAP.share)))

const inView = (v: View, x: number, y: number, w: number, h: number) => x + w > v.x && x < v.x + v.w && y + h > v.y && y < v.y + v.h
/** She with her tower. */
const sheInView = (g: Game, v: View, { x, y }: Point = g.her) => { const h = 24 + 8 * tower(g).length; return inView(v, x - 11, y - h, 22, h) }

/** She sets off from the floor at `x`. */
function setOff(g: Game, w: World, view: View, x: number, lane: Lane) {
  const path = pathTo(lane, x, aim(g, w)), colour = COLOURS[tower(g).at(-1)!]
  g.marks = Array.from({ length: 13 }, (_, i) => along(path, MARK * (i + 1))).map(({ x, y }) => ({ x, y, colour }))
  if (!w.calm) {
    let lost = 60
    for (let d = 0; d < 900; d += 15) if (sheInView(g, view, along(path, d))) { lost = d + 200; break }
    g.run = { path, went: 0, seen: false, lost }
    g.her = along(path, 0)
    enter(g, 'run')
    return
  }
  // At the edge of the view on the side of her way.
  const him: Lane = w.lane === 'upper' ? 'upper' : 'ground', goal = aim(g, w)
  const side = Math.sign((goal.lane === him ? goal.x : END[him]) - w.x) || 1
  const edge = side < 0 ? view.x + 14 : view.x + view.w - 14
  g.her = { x: Math.max(WALK[him].min, Math.min(WALK[him].max, edge)), y: rowAt(him, 0), lane: him, face: side as 1 | -1 }
  enter(g, 'edge')
}
/** Down to the floor from where she is, then off. */
function leapDown(g: Game, w: World, view: View, from: Point, lane: Lane) {
  if (w.calm) { setOff(g, w, view, from.x, lane); return }
  g.leap = from
  g.her = { x: from.x, y: top(lane) + FLOOR, lane, face: Math.sign(pathTo(lane, from.x, aim(g, w))[0].to - from.x) < 0 ? -1 : 1 }
  enter(g, 'leap')
}
/** The middle of what she sits in, on its lowest row. */
export function perch(id: PlaceId): Point & { lane: Lane } {
  const { box: [x, y, w, h], lane } = spotOf(id)
  return { x: Math.round(x + w / 2), y: y + h, lane }
}

function sitDown(g: Game, w: World, view: View) {
  const next = g.next
  g.next = null
  g.run = null
  if (next === 'home') { g.place = null; enter(g, 'home'); return }
  g.place = next as PlaceId | 'double'
  g.bored = 0
  // What he already stands at when she hides is no look of his.
  g.search = { order: [], near: {}, stale: IDS.filter((id) => nearPlace(w, id)) }
  if (next === 'double') {
    const up = w.lane === 'upper', at = up ? sideOf(g, w, view) : { side: -1, x: STAIRS.top - gapOf(view), seen: false }
    // With reduced motion he does not walk in, he stands where he will stay.
    const x = up && w.calm ? w.x + at.side * gapOf(view) : at.x
    g.twin = { x: Math.max(WALK.upper.min, Math.min(WALK.upper.max, x)), face: up ? w.face : 1, mode: 'stand', walked: 0, since: w.now, lane: 'upper' }
    if (at.seen) puff(g, { x: g.twin.x, y: top('upper') + FLOOR })
  } else g.used.push(next as PlaceId)
  enter(g, 'hidden')
}

const nearPlace = (w: World, id: PlaceId) => { const s = spotOf(id); return s.lane === w.lane && Math.abs(w.x - s.at) <= LOOK.near }
function watch(g: Game, w: World, ms: number) {
  const { order, near } = g.search
  g.search.stale = g.search.stale.filter((id) => nearPlace(w, id))
  for (const { id } of HIDES) {
    near[id] = nearPlace(w, id) && !g.search.stale.includes(id) ? (near[id] ?? 0) + ms : 0
    if (near[id] >= LOOK.ms && !order.includes(id)) order.push(id)
  }
}

/** He has her: the disguise falls and the top pot goes over to him. */
function caught(g: Game, w: World) {
  const from = g.place === 'double' ? { x: g.twin!.x, y: top('upper') + FLOOR - 60 } : { x: perch(g.place!).x, y: spotOf(g.place!).box[1] }
  const pot = tower(g).at(-1)!
  if (g.place !== 'double') {
    if (!g.search.order.includes(g.place!)) g.search.order.push(g.place!)
    g.notes = learn(g.notes, g.search.order)
    puff(g, perch(g.place!))
  }
  g.found++
  g.marks = []
  join(g, w, pot, g.pots[pot], from, T.leap)
  enter(g, 'caught')
}

/** Used while she cannot be used by accident of time: he is on his way to her, or his hand is out. */
const wanted = (w: World) => w.goal?.use === SPARKLE || w.using === SPARKLE

/** Nobody found her for so long: out she comes, across the view, and into a room next to him. */
function comeOut(g: Game, w: World, view: View) {
  const from = perch(g.place as PlaceId), lane = w.lane as Lane
  g.outs++
  const [x, y, bw, bh] = spotOf(g.place as PlaceId).box
  pick(g, w, roomsOf(w).flatMap((r) => NEXT_DOOR[r]))
  if (inView(view, x, y, bw, bh)) { puff(g, from); leapDown(g, w, view, from, from.lane); return }
  // From beyond one edge to beyond the other; where the house ends in the view she is there with a puff.
  const goal = aim(g, w), side = Math.sign((goal.lane === lane ? goal.x : END[lane]) - w.x) || 1
  const edge = side > 0 ? view.x - 14 : view.x + view.w + 14, start = Math.max(WALK[lane].min, Math.min(WALK[lane].max, edge))
  if (start !== edge && !w.calm) puff(g, { x: start, y: top(lane) + FLOOR })
  setOff(g, w, view, start, lane)
}

/** His way as it lies behind him, long enough for the row. */
function follow(g: Game, w: World) {
  const last = g.trail.at(-1)
  if (last && last.d === w.walked) return
  g.trail.push({ d: w.walked, x: w.x, y: rowOf(w) })
  // Only cut now and then: the array is short, but this runs every frame.
  if (g.trail.length > 600) g.trail.splice(0, g.trail.findIndex((p) => p.d > w.walked - 160))
}
/** The point on his way after `d` units of it. */
export function onTrail(g: Game, d: number): Point {
  const t = g.trail
  let i = t.length - 1
  while (i > 0 && t[i - 1].d >= d) i--
  const b = t[i], a = t[i - 1]
  if (!a || d >= b.d || d <= a.d) return a && d <= a.d ? a : b
  const p = (d - a.d) / (b.d - a.d)
  return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p }
}
const slot = (w: World, k: number, [first, each]: readonly [number, number]) => w.walked - first - each * k
function join(g: Game, w: World, i: number, m: Mover, from: Point, ms: number) {
  g.row.push(i)
  const gaps = g.march === null ? ROW.pots : ROW.figures
  m.where = 'row'
  m.s = slot(w, g.row.length - 1, gaps)
  m.hop = w.calm ? null : { from, since: g.now, ms }
}
/** Pots hop from point to point of his way, so that they always stand when he stands. */
function hopOn(g: Game, w: World) {
  const each = ROW.pots[1]
  for (const [k, i] of g.row.entries()) {
    const pot = g.pots[i], s = slot(w, k, ROW.pots)
    if (w.calm) { pot.s = s; continue }
    if (pot.hop) continue
    const far = Math.floor((s - pot.s) / each)
    if (far < 1) continue
    pot.hop = { from: onTrail(g, pot.s), since: g.now, ms: T.hop }
    pot.s += each * Math.min(2, far)
  }
}
/** Pots go home to the shelf, the Seer paints, and in the end five figures march. */
function paint(g: Game, w: World) {
  const near = w.lane === 'ground' && Math.abs(w.x - SEER_X) <= 90
  do {
    if (!g.brush && near && g.march === null) {
      const i = g.row.find((n) => !g.pots[n].hop)
      if (i !== undefined) {
        const pot = g.pots[i]
        pot.hop = w.calm ? null : { from: onTrail(g, pot.s), since: g.now, ms: T.home }
        pot.where = 'shelf'
        g.row = g.row.filter((n) => n !== i)
        g.brush = { pot: i, since: g.now }
      }
    }
    if (!g.brush) break
    const figure = g.figures[g.brush.pot], age = g.now - g.brush.since
    if (!figure.painted && (w.calm || age >= T.paint)) {
      figure.painted = true
      figure.since = w.calm ? -1e9 : g.now
      if (g.figures.every((f) => f.painted)) { g.notes = { ...g.notes, painted: true }; speak(w, SEER, LINES.back) }
    }
    if (!w.calm && age < T.painted) break
    g.brush = null
  } while (w.calm)
  // They wait for him if he has run off meanwhile.
  if (g.march === null && !g.brush && g.pots.every((p) => p.where === 'shelf') && g.figures.every((f) => f.painted && f.where === 'shelf') && g.found === 5
    && w.lane === 'ground' && Math.abs(w.x - SEER_X) <= 240) g.march = g.now
  if (g.march !== null) for (const [i, figure] of g.figures.entries())
    if (figure.where === 'shelf' && (w.calm || g.now - g.march >= i * T.file)) join(g, w, i, figure, figureHome(i), T.leap)
  if (g.march !== null) for (const [k, i] of g.row.entries()) g.figures[i].s = slot(w, k, ROW.figures)
}

/** He has pots behind him, or the Seer is painting. */
export const hasPaint = (g: Game) => g.brush !== null || (g.march === null && g.row.length > 0)
/** The visitor sends him to a thing. To the Seer he only brings the paint as long as there is any: what counts is now and not his arrival, for with reduced motion all is painted by then. */
export function send(g: Game | null, w: World, id: string) {
  if (g && id === SEER.id && hasPaint(g)) walkTo(w, SEER.at, SEER.lane)
  else goUse(w, id)
}

/** The second Thọ: every step of the first, at the same distance, until a wall stops him. */
function copy(g: Game, w: World, view: View, ms: number) {
  const twin = g.twin!, was = twin.x, both = w.lane === 'upper' && g.him.lane === 'upper'
  let x = was + (both ? w.x - g.him.x : 0)
  if (w.lane === 'upper' && !w.calm) {
    // From out of sight he comes near enough to be seen.
    const far = Math.abs(x - w.x) - gapOf(view)
    if (far > 0) x -= Math.sign(x - w.x) * Math.min(far, (GAP.walk * ms) / 1000)
  }
  twin.x = Math.max(WALK.upper.min, Math.min(WALK.upper.max, x))
  const step = twin.x - was, mode = both && w.mode === 'use' ? 'use' : Math.abs(step) < 1e-6 ? 'stand' : both && moving(w) ? w.mode : 'walk'
  twin.walked += Math.abs(step)
  if (w.lane === 'upper') twin.face = moving(w) || w.mode === 'use' || mode === 'stand' ? w.face : step < 0 ? -1 : 1
  if (twin.mode !== mode) { twin.mode = mode; twin.since = w.now }
}

function again(g: Game, w: World) {
  g.figures.forEach((f, i) => {
    if (f.where === 'row' && !w.calm) puff(g, onTrail(g, f.s))
    g.figures[i] = { ...shelved(), painted: false, since: -1e9 }
  })
  for (const pot of g.pots) {
    pot.hop = pot.where === 'row' && !w.calm ? { from: onTrail(g, pot.s), since: g.now, ms: T.leap } : null
    pot.where = 'head'
  }
  Object.assign(g, { row: [], brush: null, march: null, found: 0, outs: 0, used: [], place: null, notes: { ...g.notes, painted: false } })
  enter(g, 'again')
}

/** Once a frame, after the house's `step`. Time is the house's clock, so behind an open page she stands still with it. `waiting`: a page or panel is open.
 * `handled`: the visitor has pressed, tapped or focused something. */
export function stepGame(g: Game, w: World, view: View, waiting: boolean, handled: boolean) {
  const ms = w.now - g.now
  g.now = w.now
  follow(g, w)
  g.puffs = g.puffs.filter((p) => g.now - p.since < T.puff)
  for (const m of [...g.pots, ...g.figures]) if (m.hop && g.now - m.hop.since >= m.hop.ms) { m.hop = null; if ('landed' in m) (m as Pot).landed = g.now }
  if (g.march === null) hopOn(g, w)
  paint(g, w)

  const age = g.now - g.since, used = (w.used[SPARKLE] ?? 0) > g.touched
  g.touched = w.used[SPARKLE] ?? 0
  switch (g.phase) {
    case 'before':
      if (waiting) break
      // Nobody is there: she shows herself. He sets off with the shelf on the screen: at once. He has left without having seen it: behind his back.
      if (!handled && g.now >= T.alone) {
        if (!w.calm && !shelfIn(view)) { g.eye = 'her'; break }
      } else if (w.walked > 0 && shelfIn(view)) { g.eye = 'held'; g.pace = T.haste }
      else if (w.lane === 'ground' && w.x >= shop.x) break
      pick(g, w, g.notes.searches === 0 ? SOON : undefined)
      if (w.calm) {
        for (const pot of g.pots) pot.where = 'head'
        speak(w, SEER, LINES.theft)
        setOff(g, w, view, SHELF.x, 'ground')
      } else { g.her = { ...SHELF, lane: 'ground', face: -1 }; enter(g, 'theft') }
      break
    case 'theft': {
      const { peek, next } = g.pace
      g.pots.forEach((pot, i) => { if (pot.where === 'shelf' && age >= peek + i * next) { pot.where = 'head'; pot.hop = { from: potHome(i), since: g.now, ms: T.up } } })
      if (age < peek + 4 * next + T.up + T.wait) break
      g.flinch = g.now
      speak(w, SEER, LINES.theft)
      leapDown(g, w, view, SHELF, 'ground')
      break
    }
    case 'leap':
      if (age < T.leap) break
      g.leap = null
      setOff(g, w, view, g.her.x, g.her.lane as Lane)
      break
    case 'run': {
      const run = g.run!
      run.went += ((g.her.lane === 'stairs' ? FAST.stairs : FAST.floor) * ms) / 1000
      const { end, ...at } = along(run.path, run.went), seen = (g.her = at, sheInView(g, view))
      if (seen) run.seen = true
      if (end && seen) puff(g, g.her)
      if (end || (!seen && (run.seen || run.went > run.lost))) enter(g, 'away')
      break
    }
    case 'edge':
      if (age >= T.edge) enter(g, 'away')
      break
    case 'away': {
      const box = g.next === 'home' ? HOME.box : g.next === 'double' ? null : spotOf(g.next as PlaceId).box
      if (!box || age >= T.away || !inView(view, ...box)) sitDown(g, w, view)
      break
    }
    case 'hidden': {
      if (g.twin) copy(g, w, view, ms)
      else watch(g, w, ms)
      if (used) { caught(g, w); break }
      if (g.twin) {
        // Whoever only holds the arrow runs into him.
        if (w.lane === 'upper' && Math.abs(w.x - g.twin.x) < BESIDE - 0.01) { speak(w, guestAt(g.twin.x, w.x), DOUBLE.line); caught(g, w) }
        break
      }
      if (!waiting) g.bored += ms
      if (g.bored >= T.bored && g.outs < (g.found === 0 ? 1 : 2) && w.lane !== 'stairs' && !wanted(w)) comeOut(g, w, view)
      break
    }
    case 'caught':
      if (g.twin) {
        if (age < T.caught + T.bow) break
        // Her hands are empty, so she does not run home.
        puff(g, { x: g.twin.x, y: top('upper') + FLOOR })
        g.twin = null
        g.next = 'home'
        enter(g, 'away')
      } else if (age >= T.caught) {
        const from = perch(g.place as PlaceId)
        if (g.found < 4) pick(g, w)
        else g.next = 'double'
        leapDown(g, w, view, from, from.lane)
      }
      break
    case 'home':
      if (used) again(g, w)
      break
    case 'again':
      if (age < T.grin) break
      pick(g, w)
      leapDown(g, w, view, { x: HOME.box[0] + 8, y: HOME.box[1] + HOME.box[3] }, HOME.lane)
  }
  // The camera is his again: at a touch, when she has passed him, when her feet are on the floor or he leaves the held picture.
  const his = g.eye === 'her' ? handled || (g.phase === 'run' ? g.her.x <= w.x : !['before', 'theft', 'leap'].includes(g.phase))
    : (g.phase !== 'theft' && g.phase !== 'leap') || w.lane !== 'ground' || w.x < view.x + EYE.edge || w.x > view.x + view.w - EYE.edge
  if (w.calm || his) g.eye = null
  g.him = { x: w.x, lane: w.lane }
  w.guest = guestOf(g, w)
}

/** She as a thing he can use, or nothing. */
function guestOf(g: Game, w: World) {
  if (g.phase === 'home') {
    const first = usual(g.notes)
    return { ...HOME, say: first ? LINES.usual(first) : LINES.again }
  }
  if (g.phase !== 'hidden') return null
  return g.twin ? guestAt(g.twin.x, w.lane === 'upper' ? w.x : STAIRS.top) : spotOf(g.place as PlaceId)
}
