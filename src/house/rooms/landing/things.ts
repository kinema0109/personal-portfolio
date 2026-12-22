import { en } from '../../../content/i18n/en.ts'
import type { RoomThing } from '../../world.ts'

/** `downstairs`: the opening with its railing, as high as he is, so the label stays off his face. */
export const things: readonly RoomThing[] = [
  { id: 'downstairs', label: 'Downstairs', box: [11, 159, 112, 72], at: -6, face: 1, go: 'ground' },
  { id: 'now', label: `Now: ${en.role}`, box: [107, 101, 40, 25], at: 112, face: 1, opens: 'cv' },
  { id: 'landing-lamp', label: 'Lamp', box: [125, 20, 24, 50], at: 137, face: 1 },
  { id: 'router', label: 'Router', box: [178, 138, 27, 27], at: 164, face: 1 },
]
