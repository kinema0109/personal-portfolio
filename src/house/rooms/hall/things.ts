import type { RoomThing } from '../../world.ts'

/** The lower half of the flight. */
export const things: readonly RoomThing[] = [
  { id: 'upstairs', label: 'Upstairs', box: [112, 100, 110, 131], at: 236, face: -1, go: 'upper' },
]
