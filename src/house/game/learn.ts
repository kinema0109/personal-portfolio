/**
 * How Sparkle learns where a visitor looks: multiplicative weights (Hedge) over the nine places. Every place has a sum of
 * losses; the earlier it is looked at in a search, the more it loses. Pure functions, and nothing leaves the browser.
 */
import { PLACES, type RoomId } from '../layout.ts'
import { hide, IDS, type PlaceId } from './places.ts'

export interface Notes {
  v: 1
  losses: Record<PlaceId, number>
  /** In which room how many searches began. */
  firsts: Record<RoomId, number>
  searches: number
  /** The five figures are painted. */
  painted: boolean
}

/** `turn`: what a place loses for each later turn; `keep`: what is left of old losses after a search; `chance`: the share of blind luck. */
export const TUNING = { rate: 2, turn: 0.6, keep: 0.9, chance: 0.1 }

const zeros = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>
const ROOMS = PLACES.map((p) => p.id)
export const fresh = (): Notes => ({ v: 1, losses: zeros(IDS), firsts: zeros(ROOMS), searches: 0, painted: false })

/** The odds of every place; those not allowed are at 0. */
export function odds(notes: Notes, allowed: readonly PlaceId[], { rate, chance } = TUNING): Record<PlaceId, number> {
  // From the smallest loss, so that the weights never all round to 0.
  const least = Math.min(...allowed.map((id) => notes.losses[id]))
  const weight = (id: PlaceId) => Math.exp(-rate * (notes.losses[id] - least))
  const sum = allowed.reduce((s, id) => s + weight(id), 0)
  const out = zeros(IDS)
  for (const id of allowed) out[id] = (1 - chance) * (weight(id) / sum) + chance / allowed.length
  return out
}

/** Picks a place by its odds; `random` gives 0 to 1 without 1. */
export function draw(odds: Record<PlaceId, number>, random: () => number): PlaceId {
  const open = IDS.filter((id) => odds[id] > 0)
  let left = random()
  return open.find((id) => (left -= odds[id]) < 0) ?? open.at(-1)!
}

/** The notes after a search in which he looked at these places, in this order. */
export function learn(notes: Notes, order: readonly PlaceId[], { turn, keep } = TUNING): Notes {
  const seen = [...new Set(order)]
  const losses = zeros(IDS), firsts = { ...notes.firsts }
  for (const id of IDS) losses[id] = notes.losses[id] * keep + (seen.includes(id) ? turn ** seen.indexOf(id) : 0)
  if (seen.length) firsts[hide(seen[0]).room]++
  return { ...notes, losses, firsts, searches: notes.searches + 1 }
}

/** The room he mostly begins in, once the notes say so: after four searches, for at least half of them, or `always`. */
export function usual({ firsts, searches }: Notes): { room: RoomId; always: boolean } | null {
  const room = ROOMS.reduce((a, b) => (firsts[b] > firsts[a] ? b : a))
  return searches >= 4 && firsts[room] * 2 >= searches ? { room, always: firsts[room] === searches } : null
}

export const pack = (notes: Notes) => JSON.stringify(notes)
/** Anything but whole notes of this version gives fresh ones. */
export function unpack(text: string | null): Notes {
  try {
    const n = JSON.parse(text!) as Notes
    // A sum of losses stays below 1 / (1 - keep), so 100 is nonsense for any tuning.
    const good = n.v === 1 && typeof n.painted === 'boolean' && Number.isInteger(n.searches) && n.searches >= 0
      && IDS.every((id) => Number.isFinite(n.losses[id]) && n.losses[id] >= 0 && n.losses[id] <= 100) && ROOMS.every((id) => Number.isInteger(n.firsts[id]) && n.firsts[id] >= 0 && n.firsts[id] <= n.searches)
    if (!good) return fresh()
    const pick = <K extends string>(keys: readonly K[], from: Record<K, number>) => Object.fromEntries(keys.map((k) => [k, from[k]])) as Record<K, number>
    return { v: 1, losses: pick(IDS, n.losses), firsts: pick(ROOMS, n.firsts), searches: n.searches, painted: n.painted }
  } catch { return fresh() }
}

/** A generator that gives the same numbers for the same seed (mulberry32), for `?seed=N`. */
export function seeded(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}
