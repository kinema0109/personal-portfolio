/**
 * The walkable house without its pictures: where things stand, how Thọ walks to them and what happens
 * when he uses them. No DOM here, so tests/house.test.ts can walk him through both rooms.
 * All positions are scene units; one unit is one art pixel.
 */
export type Thing =
  | 'flower' | 'fan' | 'pylon' | 'album' | 'chair' | 'pc' | 'sparkle' | 'drawer' | 'sparxie'
  | 'seer' | 'lamp' | 'paint' | 'toolbox' | 'alpha' | 'ball'
export type PanelId = 'projects' | 'album' | 'profile'
export type Room = 'study' | 'workshop'

interface Spot {
  id: Thing
  room: Room
  label: string
  /** Outer bounds of the art; the button and the label sit on it. */
  box: readonly [x: number, y: number, w: number, h: number]
  /** Where he stands to use it, and which way he looks. */
  at: number
  face: 1 | -1
}

/** Inner faces of the two outer walls, less half his width, and the wall between the rooms. */
export const WALK = { min: 2, max: 846 } as const
export const DOOR = 430
export const SEAT = 174

/** In tab order: left to right. Later ones lie over earlier ones, so the doll covers her chair. */
export const SPOTS: readonly Spot[] = [
  { id: 'flower', room: 'study', label: 'Sunflower', box: [26, 85, 27, 61], at: 66, face: -1 },
  { id: 'fan', room: 'study', label: 'Fan', box: [94, 73, 20, 31], at: 80, face: 1 },
  { id: 'pylon', room: 'study', label: 'Pylon', box: [100, 120, 21, 27], at: 86, face: 1 },
  { id: 'album', room: 'study', label: 'Games Gallery', box: [118, 84, 34, 21], at: 104, face: 1 },
  { id: 'chair', room: 'study', label: 'Desk chair', box: [145, 100, 50, 46], at: SEAT, face: 1 },
  { id: 'sparkle', room: 'study', label: 'Sparkle', box: [159, 98, 17, 18], at: 140, face: 1 },
  { id: 'pc', room: 'study', label: 'Projects', box: [192, 72, 52, 32], at: SEAT, face: 1 },
  { id: 'drawer', room: 'study', label: 'Profile', box: [246, 112, 28, 31], at: 234, face: 1 },
  { id: 'sparxie', room: 'study', label: 'Sparxie', box: [388, 44, 20, 44], at: 374, face: 1 },
  { id: 'seer', room: 'workshop', label: 'Grey Seer', box: [508, 51, 82, 99], at: 492, face: 1 },
  { id: 'lamp', room: 'workshop', label: 'Lamp', box: [575, 38, 60, 28], at: 610, face: -1 },
  { id: 'paint', room: 'workshop', label: 'Grey figures', box: [636, 43, 80, 18], at: 624, face: 1 },
  { id: 'toolbox', room: 'workshop', label: 'Toolbox', box: [644, 82, 36, 22], at: 694, face: -1 },
  { id: 'alpha', room: 'workshop', label: 'Alpha Legion', box: [723, 29, 87, 112], at: 708, face: 1 },
  { id: 'ball', room: 'workshop', label: 'Master Ball', box: [824, 95, 26, 50], at: 810, face: 1 },
]
export const spot = (id: Thing) => SPOTS.find((s) => s.id === id)!

export const SPEED = 88
/** Ground covered by one drawn walk frame, so the planted foot does not slide. */
export const STRIDE = 7.75
export const FIGURES = 5
const SIT_MS = 260
const HOP_MS = 700
/** How long he holds his hand out, and when within that the thing answers. */
const USE_MS = 520
const USE_HIT = 220
const PAINT_MS = 1100
/** Where Sparkle waits while he has the chair. */
export const SPARKLE_FLOOR = { x: 226, y: 132 } as const
export const SPARKLE_CHAIR = { x: 159, y: 98 } as const

/** Short lines, said after the action has begun. */
const LINES = {
  sparkle: 'I kept the seat warm and moved one of your saves.',
  sparxie: 'Chat voted for the top shelf.',
  seer: 'If it smears, the brush betrayed me.',
  alpha: 'The one you primed yesterday was someone else.',
  // The owner's own line, from the present room (src/content/i18n/en.ts, pylonLine).
  pylon: 'You must construct additional pylons.',
} as const

export interface Sun { id: number; x: number; born: number; taken: number | null }

export interface World {
  now: number
  x: number
  face: 1 | -1
  mode: 'stand' | 'walk' | 'use' | 'sitting' | 'seated' | 'rising'
  /** When the present mode began. */
  since: number
  /** Distance walked, which picks the walk frame. */
  walked: number
  /** A place to walk to, and what to use there. */
  goal: { x: number; use: Thing | null } | null
  using: Thing | null
  hit: boolean
  /** Opened by the page once he is sitting down. */
  wantsPanel: PanelId | null
  power: boolean
  lamp: boolean
  fan: boolean
  toolbox: boolean
  painted: number
  suns: Sun[]
  charged: number
  sparkle: { on: 'chair' | 'floor'; hopAt: number }
  /** When each thing was last used; the drawing plays its reaction from this. */
  reacted: Partial<Record<Thing, number>>
  say: { who: Thing | 'tho'; text: string; until: number } | null
}

export const newWorld = (): World => ({
  now: 0, x: 292, face: -1, mode: 'stand', since: 0, walked: 0, goal: null, using: null, hit: false,
  wantsPanel: null, power: true, lamp: true, fan: true, toolbox: false, painted: 0, suns: [], charged: -9999,
  sparkle: { on: 'chair', hopAt: -9999 }, reacted: {}, say: null,
})

export const roomOf = (x: number): Room => (x < DOOR ? 'study' : 'workshop')
const clampX = (x: number) => Math.max(WALK.min, Math.min(WALK.max, x))
const enter = (w: World, mode: World['mode']) => { w.mode = mode; w.since = w.now }
const seatedDown = (w: World) => w.mode === 'seated' || w.mode === 'sitting'

/** Walk to a place on the floor. */
export function walkTo(w: World, x: number) {
  w.goal = { x: clampX(x), use: null }
  w.wantsPanel = null
}

/** Walk to a thing and use it. */
export function goUse(w: World, id: Thing) {
  w.wantsPanel = null
  // Sparkle leaves the chair when he sits, so he walks to wherever she is now.
  const x = id === 'sparkle' && w.sparkle.on === 'floor' ? SPARKLE_FLOOR.x - 16 : spot(id).at
  // Already in the chair: the PC, and the chair itself, need no walk.
  if (seatedDown(w) && (id === 'pc' || id === 'chair')) {
    w.goal = null
    if (id === 'pc') openPc(w)
    return
  }
  w.goal = { x, use: id }
}

/** What Enter would use from here: the thing whose standing place is nearest and within reach. */
export function nearest(w: World): Thing | null {
  if (w.mode === 'seated') return 'pc'
  let best: Thing | null = null
  let reach = 24
  for (const s of SPOTS) {
    if (s.id === 'chair') continue // The PC sits him down too, and Enter should do the useful one.
    const at = s.id === 'sparkle' && w.sparkle.on === 'floor' ? SPARKLE_FLOOR.x - 16 : s.at
    // Measured to the thing as well as to its standing place, so standing right in front counts.
    const middle = s.id === 'sparkle' && w.sparkle.on === 'floor' ? SPARKLE_FLOOR.x + 8 : s.box[0] + s.box[2] / 2
    const d = Math.min(Math.abs(w.x - at), Math.abs(w.x - middle) + 4)
    if (d < reach) { reach = d; best = s.id }
  }
  return best
}

const speak = (w: World, who: Thing | 'tho', text: string) => {
  w.say = { who, text, until: w.now + 3600 }
}
function openPc(w: World) {
  if (w.power) w.wantsPanel = 'projects'
  else speak(w, 'tho', LINES.pylon)
}

/** The moment his hand reaches the thing. */
function react(w: World, id: Thing) {
  w.reacted[id] = w.now
  switch (id) {
    case 'flower':
      if (w.suns.length < 3) {
        const spots = [92, 60, 30].filter((x) => !w.suns.some((s) => s.x === x))
        w.suns.push({ id: w.now, x: spots[0], born: w.now, taken: null })
      }
      break
    case 'fan': w.fan = !w.fan; break
    case 'lamp': w.lamp = !w.lamp; break
    case 'toolbox': w.toolbox = !w.toolbox; break
    case 'pylon':
      w.power = !w.power
      if (!w.power) speak(w, 'tho', LINES.pylon)
      break
    case 'paint': w.painted = Math.min(FIGURES, w.painted + 1); break
    case 'sparkle': case 'sparxie': case 'seer': case 'alpha': speak(w, id, LINES[id]); break
    case 'album': w.wantsPanel = 'album'; break
    case 'drawer': w.wantsPanel = 'profile'; break
    case 'pc': case 'chair': case 'ball': break
  }
}

/** Advances the house by `ms`; `push` is the held arrow key (-1, 0 or 1). */
export function step(w: World, ms: number, push: -1 | 0 | 1) {
  w.now += ms
  const age = w.now - w.since
  if (w.say && w.now > w.say.until) w.say = null

  for (const sun of w.suns) {
    // A sun on the floor is picked up by walking over it.
    if (sun.taken === null && w.now - sun.born > 750 && Math.abs(w.x - (sun.x + 7)) < 12) sun.taken = w.now
    if (sun.taken !== null && w.now - sun.taken >= 400 && w.charged < sun.taken) w.charged = w.now
  }
  w.suns = w.suns.filter((s) => (s.taken === null ? w.now - s.born < 9000 : w.now - s.taken < 400))

  // She takes her chair back once he has walked away from it.
  if (w.sparkle.on === 'floor' && !seatedDown(w) && w.mode !== 'rising' && Math.abs(w.x - SEAT) > 70 && w.goal?.use !== 'pc' && w.goal?.use !== 'chair' && w.goal?.use !== 'sparkle')
    w.sparkle = { on: 'chair', hopAt: w.now }

  if (push !== 0) w.goal = null

  switch (w.mode) {
    case 'seated':
      if (push !== 0 || w.goal) { w.wantsPanel = null; enter(w, 'rising') }
      return
    case 'rising':
      if (age >= SIT_MS) enter(w, 'stand')
      return
    case 'sitting': {
      // Sitting waits for Sparkle to be off the chair.
      const wait = Math.max(0, w.sparkle.hopAt + HOP_MS - w.since)
      if (push !== 0 || w.goal) { w.using = null; enter(w, age > wait ? 'rising' : 'stand'); return }
      if (age >= wait + SIT_MS) {
        enter(w, 'seated')
        if (w.using === 'pc') openPc(w)
        w.using = null
      }
      return
    }
    case 'use': {
      if (!w.hit && age >= USE_HIT) { w.hit = true; if (w.using !== 'paint') react(w, w.using!) }
      const total = w.using === 'paint' ? PAINT_MS : USE_MS
      if (push === 0 && !w.goal && age < total) return
      if (w.using === 'paint' && age >= total) react(w, 'paint')
      w.using = null
      enter(w, 'stand')
    }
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
      const s = spot(use)
      w.face = s.face
      w.using = use
      if (use === 'pc' || use === 'chair') {
        w.reacted[use] = w.now
        if (w.sparkle.on === 'chair') w.sparkle = { on: 'floor', hopAt: w.now }
        enter(w, 'sitting')
      } else { w.hit = false; enter(w, 'use') }
      return
    }
  }
  if (w.mode === 'walk') enter(w, 'stand')
}

/** 0..1 through sitting down (or getting up, backwards); null while he waits for the chair. */
export function sitPose(w: World): number | null {
  const age = w.now - w.since
  if (w.mode === 'rising') return 1 - Math.min(1, age / SIT_MS)
  if (w.mode !== 'sitting') return null
  const t = (age - Math.max(0, w.sparkle.hopAt + HOP_MS - w.since)) / SIT_MS
  return t < 0 ? null : Math.min(1, t)
}

/** Sparkle's place right now, two hops between the chair and the floor. */
export function sparklePlace(w: World): { x: number; y: number } {
  const [from, to] = w.sparkle.on === 'floor' ? [SPARKLE_CHAIR, SPARKLE_FLOOR] : [SPARKLE_FLOOR, SPARKLE_CHAIR]
  const t = Math.min(1, (w.now - w.sparkle.hopAt) / HOP_MS)
  const hop = Math.abs(Math.sin(t * 2 * Math.PI)) * 14
  return { x: Math.round(from.x + (to.x - from.x) * t), y: Math.round(from.y + (to.y - from.y) * t - hop) }
}
