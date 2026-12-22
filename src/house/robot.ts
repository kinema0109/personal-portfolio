/**
 * What the robot does, without DOM: six plain functions over the site's own data and the house's things, the fixed
 * requests a visitor can press, and the order of events while one runs. No AI model is called anywhere.
 */
import { CASE_IDS, CASES } from '../content/caseDiagrams.ts'
import { en } from '../content/i18n/en.ts'
import { PROJECTS } from '../content/projects.ts'
import { site } from '../content/site.ts'
import { skillsInGroup, type SkillGroupId } from '../content/skills.ts'
import { place } from './layout.ts'
import { SPOTS } from './world.ts'

/** The projects that used a skill, by its name in the project list, each with its case studies. */
export const find_projects = ({ skill }: { skill: string }) => PROJECTS.filter((p) => p.technologies.includes(skill))
  .map(({ id, name }) => ({ id, name, cases: CASE_IDS.filter((c) => CASES[c].projectId === id) }))
export function open_case({ id }: { id: string }) {
  const found = CASE_IDS.find((c) => c === id)
  return found ? { id: found, title: en.cases[found].title } : null
}
export const list_skills = ({ group }: { group: string }) => skillsInGroup(group as SkillGroupId)
  .map(({ name, projectIds }) => ({ name, projects: projectIds.map((id) => PROJECTS.find((p) => p.id === id)!.name) }))
export const get_cv = () => site.cv
export const contact = () => site.contact.flatMap(({ id, kind, value }) => (value === null ? [] : [{ id, name: kind === 'email' ? id : en.ui.cv.contactLabels[id], href: kind === 'email' ? `mailto:${value}` : value }]))
/** A thing by what its label says before the colon. */
export function find_thing({ name }: { name: string }) {
  const s = SPOTS.find((q) => q.label.split(':')[0].toLowerCase() === name.toLowerCase())
  if (!s) return null
  const { name: room, lane: floor } = place(s.room)
  return { id: s.id, at: s.at, lane: s.lane, room, floor }
}

export type Call =
  | { fn: 'find_projects'; args: { skill: string } } | { fn: 'open_case'; args: { id: string } } | { fn: 'list_skills'; args: { group: string } }
  | { fn: 'get_cv' } | { fn: 'contact' } | { fn: 'find_thing'; args: { name: string } }
/** The drawers of the cabinet, from top left to bottom right; their signs are in scripts/house/workshop.py. */
export const DRAWERS: readonly Call['fn'][] = ['find_projects', 'open_case', 'list_skills', 'get_cv', 'contact', 'find_thing']
/** The drawer that stands open while nobody asks. */
const REST = 1

export type Result =
  | { fn: 'find_projects'; found: ReturnType<typeof find_projects> } | { fn: 'open_case'; found: ReturnType<typeof open_case> }
  | { fn: 'list_skills'; found: ReturnType<typeof list_skills> } | { fn: 'get_cv'; found: ReturnType<typeof get_cv> }
  | { fn: 'contact'; found: ReturnType<typeof contact> } | { fn: 'find_thing'; found: ReturnType<typeof find_thing> }

export const run = (call: Call): Result => {
  switch (call.fn) {
    case 'find_projects': return { fn: call.fn, found: find_projects(call.args) }
    case 'open_case': return { fn: call.fn, found: open_case(call.args) }
    case 'list_skills': return { fn: call.fn, found: list_skills(call.args) }
    case 'get_cv': return { fn: call.fn, found: get_cv() }
    case 'contact': return { fn: call.fn, found: contact() }
    case 'find_thing': return { fn: call.fn, found: find_thing(call.args) }
  }
}
export const write = (call: Call) =>
  `${call.fn}(${'args' in call ? `{ ${Object.entries(call.args).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')} }` : ''})`
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
/** The line in the log, and the shorter one for the X-ray. */
export function sum(r: Result): { line: string; short: string } {
  const same = (line: string) => ({ line, short: line })
  switch (r.fn) {
    case 'find_projects': { const short = count(r.found.length, 'project'); return { short, line: r.found.length ? `${short}: ${r.found.map((p) => p.name).join(', ')}` : short } }
    case 'open_case': return same(r.found?.title ?? count(0, 'case'))
    case 'list_skills': return same(count(r.found.length, 'skill'))
    case 'get_cv': return same(en.ui.topbar.cv)
    case 'contact': return same(r.found.map((c) => c.name).join(', '))
    case 'find_thing': return same(r.found ? `${r.found.room}, ${r.found.floor} floor` : count(0, 'thing'))
  }
}

export interface Request { label: string; first: Call; then?: (first: Result) => Call | null }
export const REQUESTS: readonly Request[] = [
  { label: 'Projects with MongoDB', first: { fn: 'find_projects', args: { skill: 'MongoDB' } } },
  {
    label: 'Show me the MCP server', first: { fn: 'find_projects', args: { skill: 'MCP' } },
    then: (r) => {
      const id = r.fn === 'find_projects' && r.found.flatMap((p) => p.cases).find((c) => c.endsWith('-mcp'))
      return id ? { fn: 'open_case', args: { id } } : null
    },
  },
  { label: 'Back-end skills', first: { fn: 'list_skills', args: { group: 'backend' } } },
  { label: 'Open the CV', first: { fn: 'get_cv' } },
  { label: 'Get in touch', first: { fn: 'contact' } },
  { label: 'Where is the 3D printer?', first: { fn: 'find_thing', args: { name: '3D printer' } } },
]

/** One call in the log; everything but `call` is empty until the robot is back. */
export interface Entry { id: number; call: string; line: string; short: string; time: string; result: Result | null }
/** The cabinet: which drawer is open, which one was, since when, and whether the robot flies there. */
export interface Drawer { open: number; was: number; since: number; trip: boolean }
export interface Talk {
  /** The last few calls, newest last. A new array whenever it changes. */
  log: readonly Entry[]
  busy: { request: number; since: number; answer: Pick<Entry, 'line' | 'short' | 'time'> & { result: Result } } | null
  drawer: Drawer
}
export const newTalk = (): Talk => ({ log: [], busy: null, drawer: { open: REST, was: REST, since: -1e9, trip: false } })

/** In ms from the start of a call: he is at the drawer, he has the card, he is back. Without a flight a call takes `still`. */
export const TRIP = { there: 450, take: 700, back: 1150, still: 250 }
const KEEP = 6

function begin(t: Talk, request: number, call: Call, now: number, calm: boolean) {
  const from = performance.now()
  const result = run(call)
  const ms = performance.now() - from
  t.busy = { request, since: now, answer: { ...sum(result), time: ms < 0.1 ? 'under 0.1 ms' : `${ms.toFixed(1)} ms`, result } }
  t.log = [...t.log, { id: (t.log.at(-1)?.id ?? 0) + 1, call: write(call), line: '', short: '', time: '', result: null }].slice(-KEEP)
  t.drawer = { open: DRAWERS.indexOf(call.fn), was: t.drawer.open, since: now, trip: !calm }
}
/** The robot is back: writes the result, and starts the second call of a pair. Returns the result of the last one. */
function finish(t: Talk, now: number, calm: boolean): Result | null {
  const { request, answer } = t.busy!
  t.log = [...t.log.slice(0, -1), { ...t.log.at(-1)!, ...answer }]
  t.busy = null
  const next = REQUESTS[request].first.fn === answer.result.fn ? REQUESTS[request].then?.(answer.result) : null
  if (next) { begin(t, request, next, now, calm); return null }
  return answer.result
}
/** Everything still to come, at once and without a flight. */
export function skip(t: Talk, now: number): Result | null {
  let last: Result | null = null
  while (t.busy) last = finish(t, now, true)
  t.drawer = { ...t.drawer, since: -1e9, trip: false }
  return last
}
/** A request is pressed. While one runs, the same one again ends its flight and gives its result; another one ends it too and starts anew. */
export function ask(t: Talk, request: number, now: number, calm: boolean): Result | null {
  const running = t.busy?.request
  const result = t.busy && skip(t, now)
  if (running === request) return result
  begin(t, request, REQUESTS[request].first, now, calm)
  return null
}
/** Once a frame. Returns the result of a request in the frame its last call is done. */
export const tick = (t: Talk, now: number, calm: boolean): Result | null =>
  t.busy && now - t.busy.since >= (t.drawer.trip ? TRIP.back : TRIP.still) ? finish(t, now, calm) : null
/** The visitor turns away: what runs is written down, and the cabinet goes back to how it stood. */
export function leave(t: Talk, now: number) {
  skip(t, now)
  if (t.drawer.open !== REST) t.drawer = { open: REST, was: t.drawer.open, since: now, trip: false }
}
