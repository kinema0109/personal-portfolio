import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, learn } from '../../src/house/game/learn.ts'
import { hide, IDS, SEER, type PlaceId } from '../../src/house/game/places.ts'
import { type RoomId } from '../../src/house/layout.ts'
import { goUse } from '../../src/house/world.ts'
import { NEAR, PHONE, Play, WHOLE } from './play.ts'

const known = () => { let n = fresh(); for (let i = 0; i < 4; i++) n = learn(n, ['plush', 'umbrella']); return n }

/** Every third seed, so that the parts can run side by side. */
export const rounds = (part: number) => test(`a hundred rounds: four places, the double, paint, march, again; no place twice, no forbidden room, the tower counts 5 to 1 (part ${part + 1})`, () => {
  const seen = new Set<string>()
  for (let seed = part; seed < 100; seed += 3) {
    // Every other visitor has been here before; screens, keys and taps alternate, every seventh one wants no movement.
    const p = new Play(seed, seed % 2 ? known() : fresh(), seed % 7 === 3)
    p.size = [NEAR, PHONE, WHOLE][seed % 3]
    p.theft()
    const places: PlaceId[] = []
    let last: RoomId | null = null
    while (p.g.found < 5) {
      const n = p.g.found
      p.until(() => p.g.phase === 'hidden')
      assert.equal(p.g.pots.filter((q) => q.where === 'head').length, 5 - n, `seed ${seed}`)
      if (n === 4) assert.equal(p.g.place, 'double')
      else { const room = hide(p.g.place as PlaceId).room; assert.notEqual(room, last, `seed ${seed}`) }
      p.find(seed % 4 < 2)
      if (n < 4) { places.push(p.g.used.at(-1)!); last = hide(places.at(-1)!).room }
      assert.equal(p.g.found, n + 1)
    }
    assert.equal(new Set(p.g.used).size, p.g.used.length); assert.equal(places.length, 4)
    for (const id of p.g.used) seen.add(id)
    assert.equal(p.g.notes.searches, (seed % 2 ? 4 : 0) + 4, 'the double is no search')
    p.run(600); p.walk(SEER.at, 'ground')
    p.until(() => p.g.notes.painted)
    p.until(() => p.g.figures.every((f) => f.where === 'row'))
    p.until(() => p.g.phase === 'home')
    assert.ok(p.last.some((i) => i.sprite.startsWith('sit')))
    goUse(p.w, 'sparkle'); p.until(() => p.g.phase === 'run' || p.g.phase === 'edge')
    assert.equal(p.g.found, 0); assert.equal(p.g.notes.painted, false)
    assert.ok(p.g.pots.every((q) => q.where === 'head') && p.g.figures.every((f) => f.where === 'shelf' && !f.painted))
    p.until(() => p.g.phase === 'hidden'); p.find(false)
    assert.equal(p.g.found, 1)
  }
  assert.deepEqual([...seen].sort(), [...IDS].sort())
})

