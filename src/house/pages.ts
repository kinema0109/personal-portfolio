/** What a thing opens as a page over the room. No DOM here, so tests/robot.test.ts can ask for every value. */
import type { CaseId } from '../content/caseDiagrams.ts'
import { PROJECTS } from '../content/projects.ts'
import type { ProjectId } from '../content/types.ts'
import type { RoomThing } from './world.ts'

export type Page =
  | { kind: 'projects' | 'cv' | 'contact' } | { kind: 'seer' } | { kind: 'project'; id: ProjectId } | { kind: 'case'; id: CaseId }
  /** `picture`: the `file` of the picture it starts with. */
  | { kind: 'gallery'; picture?: string }

const isProject = (id: string): id is ProjectId => PROJECTS.some((p) => p.id === id)

/** The robot has its panel and the X-ray its switch; everything else is a page. */
export function pageOf({ opens, picture }: Pick<RoomThing, 'opens' | 'picture'>): Page | null {
  switch (opens) {
    case undefined: case 'robot': case 'xray': return null
    case 'projects': case 'cv': case 'contact': return { kind: opens }
    case 'seer': return { kind: opens }
    case 'gallery': return { kind: opens, picture }
    default: return isProject(opens) ? { kind: 'project', id: opens } : { kind: 'case', id: opens.replace('case:', '') as CaseId }
  }
}
