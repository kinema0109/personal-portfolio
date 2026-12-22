import { en } from '../../../content/i18n/en.ts'
import { PROJECTS } from '../../../content/projects.ts'
import type { ProjectId } from '../../../content/types.ts'
import type { RoomThing } from '../../world.ts'

const volume = (id: ProjectId, x: number, y: number, at: number, face: 1 | -1): RoomThing =>
  ({ id: `vol-${id}`, label: PROJECTS.find((p) => p.id === id)!.name, box: [x, y, 14, 26], at, face, opens: id })

/** The volumes of the upper row are above his head; beside those of the lower row he stands. */
export const things: readonly RoomThing[] = [
  { id: 'terminal', label: en.ui.hotspots.pc, box: [33, 121, 44, 49], at: 98, face: -1, opens: 'projects' },
  volume('cbpo', 131, 118, 138, 1),
  volume('ca2t', 148, 149, 175, -1),
  volume('singlekey', 226, 149, 212, 1),
  volume('theavotree', 222, 118, 230, -1),
  volume('suzu', 268, 118, 275, 1),
  volume('yokara', 283, 149, 310, -1),
  { id: 'library-lamp', label: 'Lamp', box: [322, 107, 37, 106], at: 367, face: -1 },
]
