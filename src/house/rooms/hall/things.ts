import type { RoomThing } from '../../world.ts'

/** The lower half of the flight. The flight itself is part of the shell. */
export const things: readonly RoomThing[] = [
  { id: 'upstairs', label: 'Upstairs', box: [96, 88, 82, 97], at: 191, face: -1, go: 'upper' },
]
