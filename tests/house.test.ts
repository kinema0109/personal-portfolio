import assert from 'node:assert/strict'
import test from 'node:test'
import { FIGURES, goUse, nearest, newWorld, SPOTS, step, WALK, walkTo, type Thing, type World } from '../src/house/world.ts'

const run = (w: World, ms: number, push: -1 | 0 | 1 = 0) => { for (let t = 0; t < ms; t += 16) step(w, 16, push) }

test('he reaches and uses every thing from either end of the house', () => {
  for (const start of [WALK.min, WALK.max])
    for (const { id } of SPOTS) {
      const w = newWorld()
      w.x = start
      goUse(w, id)
      run(w, 13000)
      assert.ok(w.reacted[id] !== undefined, `${id} from ${start}`)
      assert.equal(w.goal, null)
    }
})

test('the outer walls stop him, held key or tap', () => {
  const w = newWorld()
  run(w, 12000, 1)
  assert.equal(w.x, WALK.max)
  assert.equal(w.mode, 'stand')
  run(w, 12000, -1)
  assert.equal(w.x, WALK.min)
  walkTo(w, 99999)
  run(w, 12000)
  assert.equal(w.x, WALK.max)
})

test('sitting: Sparkle leaves first, the PC opens projects, walking off gives her the chair back', () => {
  const w = newWorld()
  goUse(w, 'pc')
  while (w.mode !== 'sitting') step(w, 16, 0)
  assert.equal(w.sparkle.on, 'floor')
  run(w, 1500)
  assert.equal(w.mode, 'seated')
  assert.equal(w.wantsPanel, 'projects')
  run(w, 3000, 1)
  assert.equal(w.sparkle.on, 'chair')
  assert.ok(w.x > 300)
})

test('a new order mid-way always wins, so he is never stuck', () => {
  const w = newWorld()
  const all = SPOTS.map((s) => s.id)
  for (let i = 0; i < 400; i++) {
    goUse(w, all[(i * 7) % all.length])
    run(w, (i * 137) % 1900)
    if (i % 5 === 0) run(w, 200, i % 2 ? 1 : -1)
  }
  goUse(w, 'ball')
  run(w, 12000)
  assert.equal(w.x, SPOTS.find((s) => s.id === 'ball')!.at)
})

test('every thing but the bare chair can be the one Enter uses', () => {
  const seen = new Set<Thing | null>()
  const w = newWorld()
  for (let x: number = WALK.min; x <= WALK.max; x++) { w.x = x; seen.add(nearest(w)) }
  for (const { id } of SPOTS) if (id !== 'chair') assert.ok(seen.has(id), id)
})

test('no power: the PC stays shut; figures stop at the last one', () => {
  const w = newWorld()
  goUse(w, 'pylon'); run(w, 6000)
  goUse(w, 'pc'); run(w, 6000)
  assert.equal(w.wantsPanel, null)
  for (let i = 0; i < FIGURES + 2; i++) { goUse(w, 'paint'); run(w, 9000) }
  assert.equal(w.painted, FIGURES)
})
