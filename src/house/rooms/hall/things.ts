import { cvSummary } from '../../../content/cv.ts'
import { en } from '../../../content/i18n/en.ts'
import { PROJECTS } from '../../../content/projects.ts'
import type { ProjectId } from '../../../content/types.ts'
import type { RoomThing } from '../../world.ts'

const year = (start: string) => start.slice(3)
const job = (y: string) => { const j = cvSummary.experience.find((e) => year(e.start) === y)!; return `${j.company}, ${y}` }
const project = (id: ProjectId, box: RoomThing['box'], tread: number, face: 1 | -1): RoomThing =>
  ({ id: `hall-${id}`, label: PROJECTS.find((p) => p.id === id)!.name, box, tread, face, opens: id })

/**
 * The flight, and his working life along it. What hangs beside the flight is used from a step (`tread`): below a plaque, or beside
 * and under a branch, so that he never hides it. The boxes of the four branches of 2025 lie side by side, each on a part of its own branch.
 */
export const things: readonly RoomThing[] = [
  { id: 'upstairs', label: 'Upstairs', box: [112, 100, 110, 131], at: 236, face: -1, go: 'upper' },
  { id: 'start-2018', label: `${en.cv.school}, ${year(cvSummary.education.start)}`, box: [203, 133, 35, 25], at: 210, face: 1, opens: 'cv' },
  { id: 'start-2022', label: job('2022'), box: [178, 102, 34, 25], tread: 2, face: -1, opens: 'cv' },
  project('yokara', [160, 101, 15, 18], 3, -1),
  { id: 'start-2024', label: job('2024'), box: [156, 76, 35, 25], tread: 5, face: -1, opens: 'cv' },
  project('suzu', [138, 75, 15, 18], 6, -1),
  { id: 'start-2025', label: job('2025'), box: [146, 49, 24, 25], tread: 7, face: -1, opens: 'cv' },
  project('theavotree', [105, 41, 15, 15], 8, -1),
  project('singlekey', [107, 56, 15, 15], 9, -1),
  project('cbpo', [114, 26, 15, 15], 10, -1),
  project('ca2t', [131, 25, 15, 15], 11, 1),
]
