/**
 * The walkable house without its pictures: where things stand, how Thọ walks to them, also by the stairs, and what
 * happens when he uses them. No DOM here, so tests/house.test.ts can walk him through it. All positions are scene units.
 */
import type { CaseId } from '../content/caseDiagrams.ts'
import type { ProjectId } from '../content/types.ts'
import { climbed, FLOOR, place, PLACES, STAIRS, stairY, top, WALK, type Lane, type RoomId } from './layout.ts'
import { THINGS } from './rooms/things.ts'

/**
 * What a thing opens: a project's page, a case study or another page of the site (pages.ts), the robot's panel, or the X-ray, which
 * it switches. Four ids name both a project and a case study: alone they mean the project, with `case:` before them the study.
 */
export type Opens = ProjectId | Exclude<CaseId, ProjectId> | `case:${CaseId}` | 'projects' | 'gallery' | 'cv' | 'contact' | 'seer' | 'robot' | 'xray'

/** One thing he can use, as its room describes it. Positions count from the room's own top left corner. */
interface Thing {
  /** Unique in the whole house. */
  id: string
  label: string
  /** Outer bounds of the art; the button and the label sit on it. */
  box: readonly [x: number, y: number, w: number, h: number]
  /** Which way he looks when he uses it. */
  face: 1 | -1
  /** A short line, said after the action has begun; `sayAt` is the row it is said from, if not the top of the box. */
  say?: string
  sayAt?: number
  /** What opens after the thing has answered him, see `ANSWER`. */
  opens?: Opens
  /** With `opens: 'gallery'`: the picture it starts with, by its `file` in src/content/gallery.ts. */
  picture?: string
  /** The stairs: using them takes him to this floor instead of holding his hand out. */
  go?: Lane
  /** What a screen reader hears after the label, where a seeing visitor sees more than it says. */
  heard?: string
  /** The thing whose place it takes while it is there. */
  instead?: string
}
/** Where he stands to use it: on the floor at `at`, or resting on step `tread` of the stairs. */
export type RoomThing = Thing & ({ at: number; tread?: undefined } | { tread: number; at?: undefined })
/** `lane`: what he stands on to use it, not always the floor of its room. */
export interface Spot extends Thing { at: number; room: RoomId; lane: Lane | 'stairs' }

/** Every thing in world units, room by room in Tab order. Later ones lie over earlier ones. */
export const SPOTS: readonly Spot[] = PLACES.flatMap((p) => THINGS[p.id].map(({ at, tread, ...t }): Spot => ({
  ...t, room: p.id, ...(tread === undefined ? { lane: p.lane, at: at + p.x } : { lane: 'stairs', at: STAIRS.start - STAIRS.tread * tread }), box: [t.box[0] + p.x, t.box[1] + top(p.lane), t.box[2], t.box[3]],
  sayAt: (t.sayAt ?? t.box[1]) + top(p.lane),
})))
export const spot = (id: string) => SPOTS.find((s) => s.id === id)!
/** What he can use now: the things of the rooms, and the guest. */
export const things = (w: Pick<World, 'guest'>): readonly Spot[] => (w.guest ? [...SPOTS.filter((s) => s.id !== w.guest!.instead), w.guest] : SPOTS)
export const thing = (w: World, id: string) => (w.guest?.id === id ? w.guest : SPOTS.find((s) => s.id === id))

export const SPEED = 50
/** Along x on the stairs: 0.28 s a tread. */
export const CLIMB = 32
/** The same at a run: on a way longer than `far` or with an arrow held for `held` ms, but he walks the `last` units. */
export const RUN = { speed: 110, climb: 58, far: 100, held: 700, last: 14 }
/** Ground covered by one drawn walk frame: the drawn feet move back this far from one frame to the next. */
export const STRIDE = 5
/** The same for a run frame. */
export const STRETCH = 9
/** How long he holds his hand out (on the stairs he only looks at the thing), and when within that the thing answers. */
const USE_MS = 520
const USE_HIT = 220
const REACH = 24
/** A guest this near to his standing place comes before an ordinary thing. */
const FIRST = 14
/** A thing answers with a small movement of its own, at most this long; then what it opens is there. */
export const ANSWER = 450

export interface World {
  now: number
  x: number
  /** The floor he walks on, or the stairs between them. */
  lane: Lane | 'stairs'
  face: 1 | -1
  mode: 'stand' | 'walk' | 'run' | 'use'
  /** When the present mode began. */
  since: number
  /** Distance walked, which picks the walk frame. */
  walked: number
  /** For how long an arrow is held the same way, or he goes after something that moves. */
  held: number
  /** A place to walk to, and what to use there. */
  goal: { x: number; lane: Lane | 'stairs'; use: string | null } | null
  using: string | null
  hit: boolean
  /** How often each thing was used, and when last. A thing that switches is on while its count is even. */
  used: Record<string, number>
  reacted: Record<string, number>
  /** `over`: the point the words stand above; who said them may have gone since. */
  say: { who: string; text: string; until: number; over: readonly [x: number, y: number] } | null
  /** One more thing whose place changes and which is sometimes not there. The game puts it here. */
  guest: Spot | null
  /** A used thing about to open something, and the one that has; the page takes `open` and clears it. */
  due: { id: string; at: number } | null
  open: string | null
  /** The house with its lid off. */
  xray: boolean
  /** Reduced motion: nothing moves in answer, so nothing waits for it. */
  calm: boolean
}

/** Where he stands at first: as in the approved picture of the workshop. */
export const START = { x: place('workshop').x + 141, room: place('workshop') }
export const newWorld = (): World => ({
  now: 0, x: START.x, lane: 'ground', face: 1, mode: 'stand', since: 0, walked: 0, held: 0, goal: null, using: null,
  hit: false, used: {}, reacted: {}, say: null, guest: null,
  due: null, open: null, xray: false, calm: false,
})
export const isOn = (w: World, id: string) => (w.used[id] ?? 0) % 2 === 0

/** The row under his shoes. */
export const rowOf = (w: World) => (w.lane === 'stairs' ? stairY(w.x) : top(w.lane) + FLOOR)
const END: Record<Lane, number> = { ground: STAIRS.foot, upper: STAIRS.top }
const enter = (w: World, mode: World['mode']) => { w.mode = mode; w.since = w.now }
export const moving = (w: Pick<World, 'mode'>) => w.mode === 'walk' || w.mode === 'run'

/** Walk to a place on either floor, by the stairs if need be, or to a step of them. */
export function walkTo(w: World, x: number, lane: Lane | 'stairs') {
  w.goal = { x: lane === 'stairs' ? x : Math.max(WALK[lane].min, Math.min(WALK[lane].max, x)), lane, use: null }
}

/** Walk to a thing and use it; for the stairs, take them. */
export function goUse(w: World, id: string) {
  const s = thing(w, id)
  if (!s) return
  if (s.go) walkTo(w, END[s.go], s.go)
  else w.goal = { x: s.at, lane: s.lane, use: id }
}

/** Measured to the thing as well as to its standing place, so standing right in front counts; on the stairs only his step does. */
const away = (w: World, s: Spot) => (w.lane !== s.lane || w.lane === 'stairs' ? Infinity : Math.min(Math.abs(w.x - s.at), Math.abs(w.x - (s.box[0] + s.box[2] / 2)) + 4))

/**
 * What Enter would use from here: the thing whose standing place is nearest and within reach; between those places, the thing he is in front of.
 * On the stairs only once he rests: the things there hang closer together than he can stop.
 */
export function nearest(w: World): string | null {
  if (w.lane === 'stairs' && w.mode !== 'stand') return null
  if (w.guest?.lane === w.lane && Math.abs(w.x - w.guest.at) <= FIRST) return w.guest.id
  const all = things(w)
  for (const far of [(s: Spot) => (w.lane === s.lane ? Math.abs(w.x - s.at) : Infinity), (s: Spot) => away(w, s)]) {
    let best: string | null = null
    let reach = REACH
    for (const s of all) {
      const d = far(s)
      if (d < reach) { reach = d; best = s.id }
    }
    if (best) return best
  }
  return null
}

/** Up or Down: takes the stairs from their foot or their top, and changes his mind in the middle of them. */
export function climb(w: World, to: Lane) {
  if (w.lane === to) { if (w.goal && w.goal.lane !== to) w.goal = null }
  else if (w.lane === 'stairs' || SPOTS.some((s) => s.go === to && away(w, s) < REACH)) walkTo(w, END[to], to)
}

/** Let go of the arrow on the stairs: he finishes the step he is on, so he never stands between two treads. */
function settle(w: World) {
  const up = w.face === -1
  const tread = (up ? Math.ceil : Math.floor)(climbed(w.x) / STAIRS.tread)
  if (tread <= 0) walkTo(w, END.ground, 'ground')
  else if (tread >= STAIRS.treads) walkTo(w, END.upper, 'upper')
  else w.goal = { x: w.x + climbed(w.x) - tread * STAIRS.tread, lane: 'stairs', use: null }
}

export function speak(w: World, who: Spot, text: string) {
  w.say = { who: who.id, text, until: w.now + 3600, over: [who.box[0] + who.box[2] / 2, who.sayAt ?? who.box[1]] }
}

/** The moment his hand reaches the thing. */
function react(w: World, id: string) {
  const s = thing(w, id)
  if (!s) return
  w.reacted[id] = w.now
  w.used[id] = (w.used[id] ?? 0) + 1
  const { say, opens } = s
  if (opens === 'xray') w.xray = !w.xray
  else if (opens) w.due = { id, at: w.now + (w.calm ? 0 : ANSWER) }
  if (say) speak(w, s, say)
}

/** What is left of the way to his goal, with the stairs. */
function way({ x, lane, goal }: World) {
  if (!goal) return Infinity
  if (goal.lane === lane || goal.lane === 'stairs') return Math.abs(goal.x - x)
  const end = END[goal.lane]
  return Math.abs(goal.x - end) + (lane === 'stairs' ? Math.abs(end - x) : Math.abs(END[lane] - x) + STAIRS.foot - STAIRS.top)
}

/** Advances the house by `ms`; `push` is the held arrow key (-1, 0 or 1). */
export function step(w: World, ms: number, push: -1 | 0 | 1) {
  w.now += ms
  const age = w.now - w.since
  if (w.say && w.now > w.say.until) w.say = null

  if (push !== 0) w.goal = null
  // The goal goes with a guest that moves; if it is gone, he only walks to where it was.
  const after = w.goal?.use ? thing(w, w.goal.use) : null
  const moved = !!after && after.at !== w.goal!.x
  if (after) w.goal!.x = after.at
  else if (w.goal) w.goal.use = null
  w.held = push !== 0 ? (push === w.face ? w.held + ms : 0) : moved ? w.held + ms : 0
  // Whoever walks on does not want it any more.
  if (push !== 0 || w.goal) w.due = null
  if (w.due && w.now >= w.due.at) { w.open = w.due.id; w.due = null }

  if (w.mode === 'use') {
    if (!w.hit && age >= USE_HIT) { w.hit = true; react(w, w.using!) }
    if (push === 0 && !w.goal && age < USE_MS) return
    w.using = null
    enter(w, 'stand')
  }
  if (push === 0 && !w.goal && w.lane === 'stairs' && moving(w)) settle(w)

  // The floor this move ends on, and how far it goes on the one he is on.
  const on = w.lane
  const to = push !== 0 ? (on === 'stairs' ? (push < 0 ? 'upper' : 'ground') : on) : w.goal?.lane
  if (to === undefined) { if (moving(w)) enter(w, 'stand'); return }
  const end = on !== to ? END[on === 'stairs' ? (to as Lane) : on]
    : w.goal ? w.goal.x : push < 0 ? WALK[on as Lane].min : WALK[on as Lane].max

  const left = Math.abs(end - w.x)
  if (left > 0) {
    const far = way(w)
    const runs = w.held >= RUN.held || (!!w.goal && far > RUN.last && (far > RUN.far || w.mode === 'run'))
    const want = ((on === 'stairs' ? (runs ? RUN.climb : CLIMB) : runs ? RUN.speed : SPEED) * ms) / 1000
    w.face = end > w.x ? 1 : -1
    const gone = Math.min(want, left), mode = runs ? 'run' : 'walk'
    w.x = gone === left ? end : w.x + w.face * gone
    w.walked += gone
    if (w.mode !== mode) enter(w, mode)
    if (left > want) return
  }
  if (on !== to) { w.lane = on === 'stairs' ? to : 'stairs'; return }
  if (push !== 0) { w.face = push; if (left === 0 && moving(w)) enter(w, 'stand'); return }
  const { use } = w.goal!
  w.goal = null
  if (use) {
    w.face = after!.face
    w.using = use
    w.hit = false
    enter(w, 'use')
  } else if (moving(w)) enter(w, 'stand')
}

/** The drawn walk frame, and how far (-2..2) he has moved past the moment it was drawn for. */
export function walkPose(walked: number): { frame: number; past: number } {
  const units = Math.floor(walked)
  return { frame: Math.floor(units / STRIDE) % 8, past: (units % STRIDE) - 2 }
}

/** The same for a run: past is -4..4. */
export function runPose(ran: number): { frame: number; past: number } {
  const units = Math.floor(ran)
  return { frame: Math.floor(units / STRETCH) % 8, past: (units % STRETCH) - 4 }
}

/** The name of his frame in tho.json on level floor. He blinks and breathes while he stands, but not with reduced motion. */
export function frameOf(w: Pick<World, 'mode' | 'walked' | 'now' | 'since'>, still: boolean): string {
  if (w.mode === 'walk') return `walk${walkPose(w.walked).frame}`
  if (w.mode === 'run') return `run${runPose(w.walked).frame}`
  if (w.mode === 'use') return 'reach'
  const idle = (w.now - w.since) % 3900
  return still ? 'idle0' : idle > 3780 ? 'idle2' : Math.floor(idle / 950) % 2 === 1 ? 'idle1' : 'idle0'
}

/** Rows of his cell: the hips stay with the body, the shoes stay on the floor, the legs lean between. */
export const HIP = 46
const ANKLE = 66
export const lean = (row: number, past: number) => Math.round(-past * Math.max(0, Math.min(1, (row - HIP) / (ANKLE - HIP)))) + 0

/**
 * The drawn climb frame at whole unit `x`, one per unit of floor, or null where the stairs are still level floor.
 * Six groups of nine are drawn: first tread, second, any even one, any odd one, last tread, floor; going down has its own six.
 * `rests`: the frame of that group with both shoes down.
 */
export function climbPose(x: number, face: 1 | -1, rests = false): number | null {
  const n = face === -1 ? climbed(x) : STAIRS.treads * STAIRS.tread - climbed(x)
  if (n < 0 || n >= (STAIRS.treads + 1) * STAIRS.tread) return null
  const tread = Math.floor(n / STAIRS.tread)
  const group = tread < 2 ? tread : tread > STAIRS.treads - 2 ? tread - STAIRS.treads + 5 : 2 + (tread % 2)
  if (rests) return 108 + (face === -1 ? 0 : 6) + group
  return (face === -1 ? 0 : 54) + group * STAIRS.tread + (n % STAIRS.tread)
}

/** The treads his shoes stand on at `x`: a shoe is down while his body is between 0.66 of a tread before it and 0.42 after (scripts/house/tho.py). */
export function treads(x: number, face: 1 | -1): number[] {
  const s = face === -1 ? climbed(x) / STAIRS.tread : STAIRS.treads - climbed(x) / STAIRS.tread
  return [Math.floor(s), Math.floor(s) + 1].filter((j) => s >= j - 0.66 && s <= j + 0.42).map((j) => (face === -1 ? j : STAIRS.treads - j))
    .filter((n) => n > 0 && n < STAIRS.treads)
}

/** The row where wall and floor meet, `FLOOR0` in scripts/house/hand.py: the lamp's height counts from there. */
const WALLFOOT = 201
/** A lamp as its room describes it: the bulb's place in the room, and the tangent of half the angle its shade opens to. */
export interface Lamp { x: number; y: number; open: number }
/** Half the width of its cone on the floor. */
const cone = (lamp: Lamp) => (WALLFOOT - lamp.y) * lamp.open
/** The light level on his edge that faces the bulb, `away` units beside it: 2 in the cone, 1 at its rim, 0 outside. */
export function lightOn(lamp: Lamp, away: number): 0 | 1 | 2 {
  const reach = cone(lamp), d = Math.abs(away)
  return d < reach * 0.9 ? 2 : d < reach ? 1 : 0
}
