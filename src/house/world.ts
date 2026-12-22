/**
 * The walkable workshop without its pictures: where things stand, how Thọ walks to them and what happens
 * when he uses them. No DOM here, so tests/house.test.ts can walk him through it.
 * All positions are scene units; one unit is one art pixel, counted from the top left of the room picture.
 */
export type Thing = 'sparxie' | 'seer' | 'lamp'

interface Spot {
  id: Thing
  label: string
  /** Outer bounds of the art; the button and the label sit on it. */
  box: readonly [x: number, y: number, w: number, h: number]
  /** Where he stands to use it, and which way he looks. */
  at: number
  face: 1 | -1
}

/** The finished part of the house, and how far he may walk in it: the edges less half his width. */
export const ROOM = { w: 360, h: 225 } as const
export const WALK = { min: 16, max: 344 } as const

/** In tab order: left to right. Later ones lie over earlier ones. */
export const SPOTS: readonly Spot[] = [
  { id: 'sparxie', label: 'Sparxie', box: [76, 74, 21, 52], at: 114, face: -1 },
  { id: 'seer', label: 'Grey Seer', box: [196, 107, 77, 82], at: 182, face: 1 },
  { id: 'lamp', label: 'Lamp', box: [259, 77, 62, 28], at: 334, face: -1 },
]
export const spot = (id: Thing) => SPOTS.find((s) => s.id === id)!

export const SPEED = 50
/** Ground covered by one drawn walk frame: the drawn feet move back this far from one frame to the next. */
export const STRIDE = 5
/** How long he holds his hand out, and when within that the thing answers. */
const USE_MS = 520
const USE_HIT = 220

/** Short lines, said after the action has begun. */
const LINES = {
  sparxie: 'Chat voted for the top shelf.',
  seer: 'If it smears, the brush betrayed me.',
} as const

export interface World {
  now: number
  x: number
  face: 1 | -1
  mode: 'stand' | 'walk' | 'use'
  /** When the present mode began. */
  since: number
  /** Distance walked, which picks the walk frame. */
  walked: number
  /** A place to walk to, and what to use there. */
  goal: { x: number; use: Thing | null } | null
  using: Thing | null
  hit: boolean
  lamp: boolean
  /** When each thing was last used; the drawing plays its reaction from this. */
  reacted: Partial<Record<Thing, number>>
  say: { who: Thing; text: string; until: number } | null
}

export const newWorld = (): World => ({
  now: 0, x: 182, face: 1, mode: 'stand', since: 0, walked: 0, goal: null, using: null, hit: false,
  lamp: true, reacted: {}, say: null,
})

const clampX = (x: number) => Math.max(WALK.min, Math.min(WALK.max, x))
const enter = (w: World, mode: World['mode']) => { w.mode = mode; w.since = w.now }

/** Walk to a place on the floor. */
export function walkTo(w: World, x: number) {
  w.goal = { x: clampX(x), use: null }
}

/** Walk to a thing and use it. */
export function goUse(w: World, id: Thing) {
  w.goal = { x: spot(id).at, use: id }
}

/** What Enter would use from here: the thing whose standing place is nearest and within reach. */
export function nearest(w: World): Thing | null {
  let best: Thing | null = null
  let reach = 24
  for (const s of SPOTS) {
    // Measured to the thing as well as to its standing place, so standing right in front counts.
    const d = Math.min(Math.abs(w.x - s.at), Math.abs(w.x - (s.box[0] + s.box[2] / 2)) + 4)
    if (d < reach) { reach = d; best = s.id }
  }
  return best
}

/** The moment his hand reaches the thing. */
function react(w: World, id: Thing) {
  w.reacted[id] = w.now
  if (id === 'lamp') w.lamp = !w.lamp
  else w.say = { who: id, text: LINES[id], until: w.now + 3600 }
}

/** Advances the house by `ms`; `push` is the held arrow key (-1, 0 or 1). */
export function step(w: World, ms: number, push: -1 | 0 | 1) {
  w.now += ms
  const age = w.now - w.since
  if (w.say && w.now > w.say.until) w.say = null

  if (push !== 0) w.goal = null

  if (w.mode === 'use') {
    if (!w.hit && age >= USE_HIT) { w.hit = true; react(w, w.using!) }
    if (push === 0 && !w.goal && age < USE_MS) return
    w.using = null
    enter(w, 'stand')
  }

  const dir = push !== 0 ? push : w.goal ? (Math.sign(w.goal.x - w.x) as -1 | 0 | 1) : 0
  if (dir !== 0) {
    const want = (SPEED * ms) / 1000
    const left = push !== 0 ? Infinity : Math.abs(w.goal!.x - w.x)
    const next = clampX(w.x + dir * Math.min(want, left))
    const moved = Math.abs(next - w.x)
    w.x = next
    w.walked += moved
    w.face = dir
    if (moved === 0) { if (w.mode === 'walk') enter(w, 'stand') } else if (w.mode !== 'walk') enter(w, 'walk')
    if (push !== 0 || left > want) return
  }
  if (w.goal) {
    const { use } = w.goal
    w.goal = null
    if (use) {
      w.face = spot(use).face
      w.using = use
      w.hit = false
      enter(w, 'use')
      return
    }
  }
  if (w.mode === 'walk') enter(w, 'stand')
}

/** The drawn walk frame, and how far (-2..2) he has moved past the moment it was drawn for. */
export function walkPose(walked: number): { frame: number; past: number } {
  const units = Math.floor(walked)
  return { frame: Math.floor(units / STRIDE) % 8, past: (units % STRIDE) - 2 }
}

/** Rows of his cell: the hips stay with the body, the shoes stay on the floor, the legs lean between. */
export const HIP = 46
const ANKLE = 66
export const lean = (row: number, past: number) => Math.round(-past * Math.max(0, Math.min(1, (row - HIP) / (ANKLE - HIP)))) + 0
