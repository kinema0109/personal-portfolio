/**
 * The plan of the house: which room is where. The owner may still change the order or a width; do it here, then run
 * `py scripts/house/shell.py`, which redraws the empty shells, the stairs, the roof and the ground from this list.
 * A change of the flight also needs `py scripts/house/tho.py`: his climbing frames are made for its steps.
 * One unit is one art pixel. World y 0 is the top row of the upper floor's pictures.
 */
export type RoomId = 'garden' | 'study' | 'hall' | 'workshop' | 'gallery' | 'landing' | 'library'
export type Lane = 'ground' | 'upper'

export interface Place { id: RoomId; name: string; lane: Lane; x: number; w: number }

/** In Tab order. */
export const PLACES: readonly Place[] = [
  { id: 'garden', name: 'garden', lane: 'ground', x: 0, w: 360 },
  { id: 'study', name: 'study', lane: 'ground', x: 360, w: 500 },
  { id: 'hall', name: 'stair hall', lane: 'ground', x: 860, w: 240 },
  { id: 'workshop', name: 'workshop', lane: 'ground', x: 1100, w: 480 },
  { id: 'gallery', name: 'gallery', lane: 'upper', x: 360, w: 500 },
  { id: 'landing', name: 'landing', lane: 'upper', x: 860, w: 240 },
  { id: 'library', name: 'library', lane: 'upper', x: 1100, w: 480 },
]
export const place = (id: RoomId) => PLACES.find((p) => p.id === id)!

/** One storey, the row under his soles in it, and the height of both storeys with the stone base and a strip of lawn. */
export const STOREY = 264
export const FLOOR = 231
export const HEIGHT = 564
export const top = (lane: Lane) => (lane === 'upper' ? 0 : STOREY)

const ends = (lane: Lane) => {
  const rooms = PLACES.filter((p) => p.lane === lane)
  return { from: Math.min(...rooms.map((p) => p.x)), to: Math.max(...rooms.map((p) => p.x + p.w)) }
}
/** The outer walls stand on the ends of the upper floor; the ground floor's left end is the open garden. */
export const WALLS = { left: ends('upper').from, right: ends('upper').to }
/** The picture ends some night to the right of the house. */
export const WORLD = { from: 0, to: WALLS.right + 45 }

/** How far he may walk: the outer walls are 12 units thick, and he keeps half his width off them. */
export const WALK: Record<Lane, { min: number; max: number }> = {
  ground: { min: 16, max: WALLS.right - 28 },
  upper: { min: WALLS.left + 28, max: WALLS.right - 28 },
}

/**
 * The flight along the hall's back wall: 24 risers of 11, treads of 9, rising to the left. The middle of tread `n` is at
 * `start - 9n`; tread 0 is the ground floor, tread 24 the upper one. `foot` and `top` are where he steps from the lane onto it.
 */
const hall = place('hall').x
export const STAIRS = { foot: hall + 236, start: hall + 219, tread: 9, riser: 11, treads: 24, top: hall - 6 }
/** Height of a tread above the ground floor. */
export const rise = (tread: number) => STAIRS.riser * Math.max(0, Math.min(STAIRS.treads, tread))
/** How far he has come from the middle of tread 0, in units of floor. */
export const climbed = (x: number) => STAIRS.start - x

/** The row under his soles at `x` of the flight: he rises smoothly from the middle of one tread to the next. */
export function stairY(x: number) {
  const s = climbed(x) / STAIRS.tread
  const i = Math.floor(s), p = s - i
  return STOREY + FLOOR - (rise(i) + (rise(i + 1) - rise(i)) * p * p * (3 - 2 * p))
}
