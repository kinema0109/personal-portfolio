/**
 * What her learning is worth, without the house: visitors with a habit, without one, and one who changes it, against
 * Sparkle who learns and against pure chance. The rules of a round are the game's: four places, never the room he is
 * in, never the same place twice, the very first one in hall, study or garden.
 * `node tests/game/simulate.ts` prints the table, with `house 0` (1, 2) one habit played in the house itself, with `tune RATE` it compares settings.
 */
import { draw, fresh, learn, odds, seeded, TUNING } from '../../src/house/game/learn.ts'
import { newGame, stepGame } from '../../src/house/game/game.ts'
import { hide, IDS, spotOf, type PlaceId } from '../../src/house/game/places.ts'
import { goUse, newWorld, rowOf, step, walkTo } from '../../src/house/world.ts'

const HABITS: Record<string, PlaceId[]> = {
  'near first': ['statue', 'parcel', 'umbrella', 'plush', 'flower', 'plaque', 'shroom', 'picture', 'book'],
  'upstairs first': ['plaque', 'book', 'shroom', 'picture', 'umbrella', 'parcel', 'statue', 'plush', 'flower'],
  'garden first': ['flower', 'plush', 'umbrella', 'parcel', 'statue', 'book', 'plaque', 'shroom', 'picture'],
}
const ROUNDS = 10, FINDS = 4
type Visitor = (round: number, random: () => number) => PlaceId[]

/** Mean number of places looked at before she is found, for every round. */
function play(orderOf: Visitor, tuning: typeof TUNING, people: number, seed: number): number[] {
  const sums = Array<number>(ROUNDS).fill(0), random = seeded(seed)
  for (let p = 0; p < people; p++) {
    let notes = fresh()
    for (let round = 0; round < ROUNDS; round++) {
      const used: PlaceId[] = []
      let room = 'workshop'
      for (let f = 0; f < FINDS; f++) {
        const allowed = IDS.filter((id) => !used.includes(id) && hide(id).room !== room && (notes.searches || ['hall', 'study', 'garden'].includes(hide(id).room)))
        const at = draw(odds(notes, allowed, tuning), random)
        // Where he stands because he has just found her there is no look.
        const looks = orderOf(round, random).filter((id) => id !== used.at(-1))
        const order = looks.slice(0, looks.indexOf(at) + 1)
        sums[round] += order.length
        notes = learn(notes, order, tuning)
        used.push(at); room = hide(at).room
      }
    }
  }
  return sums.map((s) => s / people / FINDS)
}
const shuffled: Visitor = (_, random) => { const a = [...IDS]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const VISITORS: Record<string, Visitor> = {
  ...Object.fromEntries(Object.entries(HABITS).map(([name, order]) => [name, () => order])),
  'at random': shuffled,
  'new habit after round 5': (round) => (round < 5 ? HABITS['near first'] : HABITS['upstairs first']),
}
export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
/** For every visitor the learner, and pure chance beside it. */
export const table = (people: number, tuning = TUNING) =>
  Object.entries(VISITORS).map(([name, order]) => ({ name, learns: play(order, tuning, people, 1), luck: play(order, { ...tuning, chance: 1 }, people, 2) }))


/** The same in the house itself: he runs from place to place in his order and also passes others, and she counts those too. */
function house(order: PlaceId[], people: number): number[] {
  const sums = Array<number>(ROUNDS).fill(0), size = { w: 480, h: 300 }
  for (let p = 0; p < people; p++) {
    const w = newWorld(), g = newGame(fresh(), seeded(p))
    const frame = () => {
      step(w, 32, 0)
      stepGame(g, w, { x: Math.max(0, Math.min(1145, w.x - 240)), y: Math.round(rowOf(w)) - 231, ...size }, false, true)
    }
    const until = (done: () => boolean) => { for (let n = 0; !done(); n++) { if (n > 20000) throw new Error(`stuck in ${g.phase}`); frame() } }
    walkTo(w, 1400, 'ground'); until(() => g.phase === 'theft')
    for (let round = 0; round < ROUNDS; round++) {
      while (g.found < 4) {
        until(() => g.phase === 'hidden')
        const n = g.found
        for (const id of order) {
          const s = spotOf(id)
          walkTo(w, s.at, s.lane); until(() => !w.goal)
          if (g.place !== id || g.phase !== 'hidden') continue
          goUse(w, 'sparkle'); until(() => g.found > n)
          sums[round] += g.search.order.length
          break
        }
      }
      until(() => g.phase === 'hidden'); goUse(w, 'sparkle'); until(() => g.phase === 'home')
      goUse(w, 'sparkle'); until(() => g.phase === 'run')
    }
  }
  return sums.map((s) => s / people / FINDS)
}

if (process.argv[1]?.endsWith('simulate.ts')) {
  const row = (name: string, a: number[]) => console.log(name.padEnd(36) + a.map((v) => v.toFixed(2).padStart(6)).join('') + mean(a).toFixed(2).padStart(8))
  const head = (title: string) => console.log(title.padEnd(36) + Array.from({ length: ROUNDS }, (_, i) => String(i + 1).padStart(6)).join('') + '    mean')
  const [, , what, which] = process.argv
  if (what === 'tune') {
    for (const keep of [0.8, 0.9]) for (const chance of [0.05, 0.1, 0.2]) {
      const t = table(150, { ...TUNING, rate: +which, keep, chance })
      console.log(`rate ${which} keep ${keep} chance ${chance}`.padEnd(30), t.map((v) => `${mean(v.learns).toFixed(2)}/${mean(v.luck).toFixed(2)}`).join('  '), ' new habit 5-10:', t[4].learns.slice(4).map((v) => v.toFixed(2)).join(' '))
    }
  } else if (what === 'house') {
    // One habit a run, so that the three can run side by side.
    const name = Object.keys(HABITS)[+which], { chance } = TUNING
    row(`${name}, in the house`, house(HABITS[name], 40))
    TUNING.chance = 1; row('  pure chance', house(HABITS[name], 40)); TUNING.chance = chance
  } else {
    head('Places looked at until she is found')
    for (const v of table(1000)) { row(v.name, v.learns); row('  pure chance', v.luck) }
  }
}
