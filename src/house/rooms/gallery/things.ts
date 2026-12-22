import { en } from '../../../content/i18n/en.ts'
import type { RoomThing } from '../../world.ts'

/** The four pictures on the wall, each with the file the album starts with. */
const PICTURES = [
  ['Storm castle', 'gallery/01-storm-castle.webp'], ['Golden field', 'gallery/03-golden-field.webp'],
  ['Artanis', 'gallery/11-artanis.webp'], ['Moon Lord', 'gallery/22-moon-lord.webp'],
] as const
const LEFT = [86, 180, 274, 368]

export const things: readonly RoomThing[] = [
  ...PICTURES.map(([label, picture], i): RoomThing => ({ id: `picture-${i + 1}`, label, box: [LEFT[i], 73, 68, 59], at: LEFT[i] + 34, face: 1, opens: 'gallery', picture })),
  { id: 'sleeper', label: en.ui.sunshroomAsleep, box: [247, 158, 30, 24], at: 233, face: 1 },
  { id: 'tv', label: 'TV and console', box: [392, 134, 83, 79], at: 378, face: 1 },
]
