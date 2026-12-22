import type { RoomThing } from '../../world.ts'

export const things: readonly RoomThing[] = [
  { id: 'seer', label: 'Grey Seer', box: [67, 107, 77, 82], at: 53, face: 1, say: 'If it smears, the brush betrayed me.' },
  { id: 'lamp', label: 'Lamp', box: [130, 77, 62, 28], at: 205, face: -1 },
]
