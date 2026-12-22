import type { RoomThing } from '../../world.ts'

export const things: readonly RoomThing[] = [
  { id: 'seer', label: 'Grey Seer', box: [188, 134, 75, 82], at: 168, face: 1, say: 'If it smears, the brush betrayed me.' },
  { id: 'lamp', label: 'Lamp', box: [241, 78, 96, 56], at: 312, face: -1 },
]
