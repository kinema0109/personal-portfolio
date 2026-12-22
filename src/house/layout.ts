/**
 * The plan of the house: which room is where. The owner may still change the order or a width; do it here, then run
 * `py scripts/house/shell.py`, which redraws the empty shells, the stairs, the roof and the ground from this list.
 * One unit is one art pixel. World y 0 is the top row of the upper floor's pictures.
 */
export type RoomId = 'garden' | 'study' | 'hall' | 'workshop' | 'gallery' | 'landing' | 'library'
export type Lane = 'ground' | 'upper'

export interface Place { id: RoomId; name: string; lane: Lane; x: number; w: number }

/** In Tab order. */
export const PLACES: readonly Place[] = [
  { id: 'garden', name: 'garden', lane: 'ground', x: 0, w: 336 },
  { id: 'study', name: 'study', lane: 'ground', x: 336, w: 444 },
  { id: 'hall', name: 'stair hall', lane: 'ground', x: 780, w: 200 },
  { id: 'workshop', name: 'workshop', lane: 'ground', x: 980, w: 433 },
  { id: 'gallery', name: 'gallery', lane: 'upper', x: 336, w: 444 },
  { id: 'landing', name: 'landing', lane: 'upper', x: 780, w: 200 },
  { id: 'library', name: 'library', lane: 'upper', x: 980, w: 433 },
]
export const place = (id: RoomId) => PLACES.find((p) => p.id === id)!

/** One storey, the row his shoes stand on in it, and the height of both storeys with the stone base. */
export const STOREY = 207
export const FLOOR = 187
export const HEIGHT = 432
export const top = (lane: Lane) => (lane === 'upper' ? 0 : STOREY)

const ends = (lane: Lane) => {
  const rooms = PLACES.filter((p) => p.lane === lane)
  return { from: Math.min(...rooms.map((p) => p.x)), to: Math.max(...rooms.map((p) => p.x + p.w)) }
}
/** The outer walls stand on the ends of the upper floor; the ground floor's left end is the open garden. */
export const WALLS = { left: ends('upper').from, right: ends('upper').to }
/** The picture ends some night and a bush to the right of the house. */
export const WORLD = { from: 0, to: WALLS.right + 45 }

/** How far he may walk: a wall is 13 units thick, and he keeps half his width off it. */
export const WALK: Record<Lane, { min: number; max: number }> = {
  ground: { min: 16, max: WALLS.right - 29 },
  upper: { min: WALLS.left + 16, max: WALLS.right - 29 },
}

/** The flight: 19 risers, rising to the left. `foot` and `top` are where he steps from the lane onto it. */
const hall = place('hall').x
export const STAIRS = { foot: hall + 191, first: hall + 170, tread: 9, top: hall - 6 }
/** Height above the ground floor of tread 0 (the floor) to 19 (the upper floor). */
export const rise = (tread: number) => (tread <= 0 ? 0 : tread >= 19 ? STOREY : 11 * tread - 2)
/** Where tread 0 has its middle, and how far he has come from there in units; 171 is the upper floor. */
const START = STAIRS.first + 4
export const climbed = (x: number) => START - x

/** The row his shoes stand on at `x` of the flight: he rises smoothly from the middle of one tread to the next. */
export function stairY(x: number) {
  const s = climbed(x) / STAIRS.tread
  const i = Math.floor(s), p = s - i
  return STOREY + FLOOR - (rise(i) + (rise(i + 1) - rise(i)) * p * p * (3 - 2 * p))
}
