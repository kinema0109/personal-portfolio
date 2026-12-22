import { en } from '../../../content/i18n/en.ts'
import { PROJECTS } from '../../../content/projects.ts'
import type { RoomThing } from '../../world.ts'

export const things: readonly RoomThing[] = [
  { id: 'zombie', label: 'The neighbour', box: [111, 118, 33, 43], at: 97, face: 1 },
  { id: 'sunflowers', label: en.ui.sunflower, box: [158, 167, 56, 51], at: 145, face: 1 },
  { id: 'slime', label: 'Slime', box: [219, 200, 38, 17], at: 206, face: 1 },
  { id: 'mailbox', label: en.ui.topbar.contact, box: [252, 160, 24, 54], at: 288, face: -1, opens: 'contact' },
  { id: 'parcel', label: `Parcel: ${PROJECTS.find((p) => p.id === 'cbpo')!.name}`, box: [328, 191, 28, 20], at: 314, face: 1, opens: 'cbpo' },
]
