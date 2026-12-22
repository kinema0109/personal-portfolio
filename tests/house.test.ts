import assert from 'node:assert/strict'
import test from 'node:test'
import { goUse, HIP, lean, nearest, newWorld, SPOTS, step, STRIDE, WALK, walkPose, walkTo, type Thing, type World } from '../src/house/world.ts'

const run = (w: World, ms: number, push: -1 | 0 | 1 = 0) => { for (let t = 0; t < ms; t += 16) step(w, 16, push) }

test('he reaches and uses every thing from either end of the room', () => {
  for (const start of [WALK.min, WALK.max])
    for (const { id, face } of SPOTS) {
      const w = newWorld()
      w.x = start
      goUse(w, id)
      run(w, 9000)
      assert.ok(w.reacted[id] !== undefined, `${id} from ${start}`)
      assert.equal(w.goal, null)
      assert.equal(w.face, face)
    }
})

test('the edges stop him, held key or tap', () => {
  const w = newWorld()
  run(w, 9000, 1)
  assert.equal(w.x, WALK.max)
  assert.equal(w.mode, 'stand')
  run(w, 9000, -1)
  assert.equal(w.x, WALK.min)
  walkTo(w, 99999)
  run(w, 9000)
  assert.equal(w.x, WALK.max)
})

test('a new order mid-way always wins, so he is never stuck', () => {
  const w = newWorld()
  const all = SPOTS.map((s) => s.id)
  for (let i = 0; i < 400; i++) {
    goUse(w, all[(i * 7) % all.length])
    run(w, (i * 137) % 1900)
    if (i % 5 === 0) run(w, 200, i % 2 ? 1 : -1)
  }
  goUse(w, 'lamp')
  run(w, 9000)
  assert.equal(w.x, SPOTS.find((s) => s.id === 'lamp')!.at)
})

test('every thing can be the one Enter uses', () => {
  const seen = new Set<Thing | null>()
  const w = newWorld()
  for (let x: number = WALK.min; x <= WALK.max; x++) { w.x = x; seen.add(nearest(w)) }
  for (const { id } of SPOTS) assert.ok(seen.has(id), id)
})

test('the lamp goes off and on again', () => {
  const w = newWorld()
  goUse(w, 'lamp'); run(w, 5000)
  assert.equal(w.lamp, false)
  goUse(w, 'lamp'); run(w, 2000)
  assert.equal(w.lamp, true)
})

test('the legs lean back as far as he has moved on, the hips not at all', () => {
  for (let walked = 0; walked < 16 * STRIDE; walked++) {
    const { frame, past } = walkPose(walked)
    assert.equal(frame * STRIDE + 2 + past, walked % (8 * STRIDE))
    assert.equal(lean(HIP, past), 0)
    assert.equal(lean(72, past), 0 - past)
  }
})
