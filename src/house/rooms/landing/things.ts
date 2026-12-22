import type { RoomThing } from '../../world.ts'

/** The opening with its railing, as high as he is, so the label stays off his face. */
export const things: readonly RoomThing[] = [
  { id: 'downstairs', label: 'Downstairs', box: [7, 108, 110, 78], at: -6, face: 1, go: 'ground' },
]
