/**
 * What is to be seen of the game now, from its state and the clock alone: a flat list, back to front, in whole world units,
 * with the names of the sprites in game.json. A sprite's anchor stands on `x, y`. Mirrored (`flip`), column c from the anchor
 * lies at x - c, as the page draws Thọ. `mark-<colour>` is no sprite: two units of that pot's colour on the floor.
 */
import { FLOOR, place, STOREY, top } from '../layout.ts'
import { frameOf, moving, STRETCH, STRIDE, type World } from '../world.ts'
import { COLOURS, EYES, figureHome, MARK, onTrail, potHome, SHELF, T, tower, type Game, type Mover, type Point } from './game.ts'
import { hide, HOME, spotOf, type PlaceId } from './places.ts'

/** Behind Thọ, from the back: what stands against the wall, her footprints, the row. Before him: she. */
export type Layer = 'wall' | 'marks' | 'row' | 'she'
export interface Item {
  sprite: string; x: number; y: number; flip: boolean; layer: Layer
  /** It stands in its own place, where its room draws it itself. */
  home?: boolean
  /** On the stairs or upstairs, so behind their rails. */
  up?: boolean
  /** Part of her as the thing he can use. */
  hers?: boolean
}
/** The tables of game.json: where the lowest pot stands on her head, how far each pot leans, where the double's head is in his cell. */
export interface Pins { towerAt: Record<string, readonly number[]>; sway: Record<string, readonly number[]>; headAt: Record<string, readonly number[]> }

const POT = 8
const above = ({ y }: Point) => Math.round(y) < STOREY + FLOOR
/** Floor under one drawn run frame of hers; how long a marching figure stands on one foot; the double's tails against his step. */
const STEP = 7
const FOOT = 200
const TAILS = [1, 0, 2, 0]
/** Middle and height of his cell, as FOOT and SOLE in draw.ts. */
const CELL = { foot: 24, sole: 73 }
/** The height of a hop, for its length. */
const ARC = { near: 4, far: 18 }

/** What she looks like while she can be seen as herself, and where she stands. */
function pose(g: Game, w: World): (Point & { sprite: string; flip: boolean }) | null {
  const age = g.now - g.since, { x, y, face } = g.her, flip = face === -1
  const breath = !w.calm && Math.floor(age / 600) % 2 === 1 ? 'stand1' : 'stand0'
  switch (g.phase) {
    case 'theft': return { ...SHELF, sprite: age < g.pace.peek ? 'peek' : breath, flip: true }
    case 'leap': {
      const p = Math.min(1, age / T.leap), from = g.leap!
      // Up a little first, then down: she lands exactly on the floor.
      return { x: from.x + (x - from.x) * p, y: from.y + (y - from.y) * p * p - 8 * Math.sin(Math.PI * p), sprite: p > 0.85 ? 'land' : 'jump', flip }
    }
    case 'run': return { x, y, sprite: `run${Math.floor(g.run!.went / STEP) % 6}`, flip }
    case 'edge': return { x, y, sprite: 'stand0', flip }
    case 'caught': {
      if (!g.twin || age < T.caught) return null
      return { x: g.twin.x, y: top('upper') + FLOOR, sprite: 'bow', flip: g.twin.face === -1 }
    }
    case 'again': return { x: HOME.box[0] + 8, y: HOME.box[1] + HOME.box[3], sprite: 'sitGrin', flip: false }
    default: return null
  }
}

/** Between the last place and the next, in an arc; `rest` is where it goes. */
function flying({ hop }: Mover, now: number, rest: Point): Point & { rises: number } {
  if (!hop) return { ...rest, rises: 0 }
  const p = Math.min(1, (now - hop.since) / hop.ms), { from } = hop
  const high = Math.abs(rest.x - from.x) + Math.abs(rest.y - from.y) > 30 ? ARC.far : ARC.near
  return { x: from.x + (rest.x - from.x) * p, y: from.y + (rest.y - from.y) * p - high * Math.sin(Math.PI * p), rises: p < 0.5 ? 1 : -1 }
}

/** Her disguise: still, now and then the small movement that gives her away, and her eyes on him when he is near. */
function disguise(g: Game, w: World, id: PlaceId): string {
  if (g.phase === 'caught') return `${id}Caught`
  const { box: [x, , width], lane } = spotOf(id), away = x + width / 2 - w.x
  if (w.calm) return `${id}0`
  if (w.lane === lane && Math.abs(away) <= EYES) return `${id}${away > 0 ? 'L' : 'R'}`
  return (g.now - g.since) % 4700 > 4300 ? `${id}1` : `${id}0`
}

export function show(g: Game, w: World, { towerAt, sway, headAt }: Pins): Item[] {
  const out: Item[] = []
  const put = (layer: Layer, sprite: string, { x, y }: Point, flip = false, more: Partial<Item> = {}) => { out.push({ sprite, x: Math.round(x), y: Math.round(y), flip, layer, ...more }) }
  const age = g.now - g.since
  const sitting = g.place && g.place !== 'double' && (g.phase === 'hidden' || g.phase === 'caught') ? g.place : null
  const she = pose(g, w), her = she && { ...she, up: g.phase === 'caught' || (g.phase !== 'theft' && g.phase !== 'again' && above(g.her)) }

  // Against the wall. As the fourth grey figure she stands where that one stood.
  for (const [i, f] of g.figures.entries()) {
    if (f.where !== 'shelf' || (sitting === 'statue' && i === 3)) continue
    put('wall', f.painted ? `fig${i}` : `grey${i}`, figureHome(i), false, { home: !f.painted })
    const wet = g.now - f.since
    if (f.painted && wet < 400) put('wall', `splash-${COLOURS[i]}${wet < 200 ? 0 : 1}`, figureHome(i))
  }
  const seat = { x: HOME.box[0] + 8, y: HOME.box[1] + HOME.box[3] }
  const blinks = g.phase === 'home' && !w.calm && age % 3900 > 3780
  if (g.phase === 'before' || g.phase === 'home') put('wall', blinks ? 'sitBlink' : 'sit', seat, false, { home: !blinks, hers: true })
  if (sitting) { const { room } = hide(sitting), p = place(room); put('wall', disguise(g, w, sitting), { x: p.x, y: top(p.lane) }, false, { hers: true }) }
  // On her shelves she is behind the pots, or at the back of the cabinet.
  const back = g.phase === 'theft' || g.phase === 'again'
  if (her && back) put('wall', her.sprite, her, her.flip)

  for (const [i, mark] of g.marks.entries()) if (g.phase !== 'run' || g.run!.went >= MARK * (i + 1)) put('marks', `mark-${mark.colour}`, mark, false, { up: above(mark) })

  // Pots on shelves, in the air and behind him.
  const heads = tower(g)
  for (const [i, pot] of g.pots.entries()) {
    let rest: Point, layer: Layer = pot.where === 'row' ? 'row' : 'wall', flip = false, up = false
    if (pot.where === 'head') {
      if (!her) continue
      const k = heads.indexOf(i), dir = her.flip ? -1 : 1, [tx, ty] = towerAt[her.sprite] ?? [0, -22]
      rest = { x: her.x + dir * (tx + (w.calm ? 0 : sway[her.sprite]?.[k] ?? 0)), y: her.y + ty - POT * k }
      layer = 'she'; flip = her.flip; up = her.up
    } else if (pot.where === 'shelf') rest = potHome(i)
    else { rest = onTrail(g, pot.s); up = above(rest) }
    const { rises, ...at } = flying(pot, g.now, rest), form = rises === 1 ? '-up' : !pot.hop && g.now - pot.landed < 70 && pot.where !== 'head' ? '-down' : ''
    put(layer, `pot-${COLOURS[i]}${form}`, at, flip, { up, home: pot.where === 'shelf' && !pot.hop && !form && g.phase !== 'theft' })
  }
  for (const i of g.march === null ? [] : g.row) {
    const f = g.figures[i], rest = onTrail(g, f.s), { rises, ...at } = flying(f, g.now, rest), ahead = onTrail(g, f.s + 4)
    const steps = !w.calm && w.now !== w.since && moving(w)
    // Every other one on the other foot.
    put('row', `fig${i}${rises ? 'a' : steps ? 'ab'[(Math.floor(w.now / FOOT) + i) % 2] : ''}`, at, ahead.x < at.x, { up: above(rest) })
  }

  if (her && !back) put('she', her.sprite, her, her.flip, { up: her.up })
  if (g.twin) {
    const { twin } = g, frame = frameOf({ ...w, ...twin }, w.calm), dir = twin.face, [hx, hy] = headAt[frame] ?? [0, 0]
    const tails = `double${moving(twin) ? TAILS[Math.floor(twin.walked / (2 * (twin.mode === 'run' ? STRETCH : STRIDE))) % 4] : 0}`
    if (g.phase === 'hidden' || age < T.caught)
      put('she', g.phase === 'caught' ? 'doubleCaught' : tails, { x: Math.round(twin.x) + dir * (hx - CELL.foot), y: top('upper') + FLOOR - CELL.sole + hy }, dir === -1, { up: true, hers: true })
  }
  if (!w.calm) for (const p of g.puffs) put('she', `pop${Math.min(2, Math.floor(((g.now - p.since) / T.puff) * 3))}`, p, false, { up: above(p) })
  const order: Layer[] = ['wall', 'marks', 'row', 'she']
  return out.sort((a, b) => order.indexOf(a.layer) - order.indexOf(b.layer))
}
/** The double's body is Thọ himself, drawn from this: null while there is no second one. */
export const secondTho = (g: Game, w: World): World | null =>
  g.twin && (g.phase === 'hidden' || g.now - g.since < T.caught) ? { ...w, ...g.twin, now: w.now } : null
