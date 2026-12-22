/** Thọ runs, and the guest: one more thing in the house whose place changes. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { climbed, PLACES, STAIRS, STOREY } from '../src/house/layout.ts'
import { climb, frameOf, goUse, nearest, newWorld, runPose, SPOTS, step, STRETCH, things, walkTo, type Spot, type World } from '../src/house/world.ts'

const tick = (w: World, push: -1 | 0 | 1 = 0) => step(w, 16, push)
const run = (w: World, ms: number, push: -1 | 0 | 1 = 0) => { for (let t = 0; t < ms; t += 16) tick(w, push) }
const until = (w: World, done: () => boolean) => { let n = 0; while (!done()) { assert.ok(n++ < 6000, 'stuck'); tick(w) } }
const middle = (id: string) => { const p = PLACES.find((q) => q.id === id)!; return { x: p.x + p.w / 2, lane: p.lane } }

/** How fast he goes, in units a second, over the next few frames. */
const pace = (w: World, push: -1 | 0 | 1 = 0) => { const from = w.walked; run(w, 160, push); return Math.round((w.walked - from) / 0.16) }

test('he runs a long way and walks its last steps, short ways he walks', () => {
  const w = newWorld()
  walkTo(w, w.x - 101, 'ground'); assert.equal(pace(w), 110); assert.equal(w.mode, 'run')
  until(w, () => Math.abs(w.x - w.goal!.x) <= 14)
  assert.equal(pace(w), 50); assert.equal(w.mode, 'walk')
  until(w, () => !w.goal); run(w, 16)
  walkTo(w, w.x + 99, 'ground'); assert.equal(pace(w), 50)
})

test('an arrow held for 0.7 s makes him run, and turning round starts that anew', () => {
  const w = newWorld()
  run(w, 640, 1); assert.equal(w.mode, 'walk')
  run(w, 160, 1); assert.equal(w.mode, 'run'); assert.equal(pace(w, 1), 110)
  run(w, 160, -1); assert.equal(w.mode, 'walk')
  run(w, 800, -1); assert.equal(w.mode, 'run')
  run(w, 32); assert.equal(w.mode, 'stand')
  run(w, 160, -1); assert.equal(w.mode, 'walk')
})

test('from the garden to the library he needs less than half of the half minute he walked', () => {
  const w = newWorld()
  w.x = middle('garden').x; walkTo(w, middle('library').x, 'upper')
  let ms = 0
  until(w, () => { ms += 16; return !w.goal })
  assert.ok(ms < 18000, `${ms} ms`)
})

test('on the stairs he climbs faster at a run, and stops on a tread as ever', () => {
  const w = newWorld()
  w.x = STAIRS.foot; climb(w, 'upper'); run(w, 160)
  assert.equal(pace(w), 58)
  run(w, 700, -1); run(w, 700)
  assert.equal(w.mode, 'stand'); assert.equal(w.lane, 'stairs')
  assert.ok(Math.abs(climbed(w.x) / STAIRS.tread - Math.round(climbed(w.x) / STAIRS.tread)) < 1e-6)
})

test('a run frame lasts nine units, leaned by up to four either way', () => {
  for (let ran = 0; ran < 16 * STRETCH; ran++) {
    const { frame, past } = runPose(ran)
    assert.equal(frame * STRETCH + 4 + past, ran % (8 * STRETCH))
    assert.ok(Math.abs(past) <= 4)
  }
})

const guest = (at: number, more: Partial<Spot> = {}): Spot => ({ id: 'guest', label: 'Guest', box: [at + 20, STOREY + 100, 20, 30], at, face: 1, say: 'Here.', room: 'workshop', lane: 'ground', ...more })

test('a guest is found, reached and used like every other thing, and is unknown once it has gone', () => {
  const w = newWorld()
  assert.equal(things(w).length, SPOTS.length)
  w.guest = guest(1480)
  assert.equal(things(w).length, SPOTS.length + 1)
  goUse(w, 'guest'); until(w, () => w.reacted.guest !== undefined)
  assert.equal(w.x, 1480); assert.equal(w.say!.text, 'Here.')
  assert.deepEqual(w.say!.over, [1510, STOREY + 100])
  w.guest = null; run(w, 600)
  assert.notEqual(nearest(w), 'guest')
  goUse(w, 'guest'); assert.equal(w.goal, null)
})

test('a guest comes before the ordinary thing within 14 units, farther off the nearer one counts', () => {
  const seer = SPOTS.find((s) => s.id === 'seer')!, w = newWorld()
  w.guest = guest(seer.at - 20)
  w.x = seer.at - 7; assert.equal(nearest(w), 'guest')
  w.x = seer.at - 5; assert.equal(nearest(w), 'seer')
  w.lane = 'upper'; assert.notEqual(nearest(w), 'guest')
})

test('a guest can take the place of a thing', () => {
  const seer = SPOTS.find((s) => s.id === 'seer')!, w = newWorld()
  w.guest = guest(seer.at, { instead: 'seer' })
  w.x = seer.at + 20
  assert.equal(nearest(w), 'guest'); assert.ok(!things(w).some((s) => s.id === 'seer'))
})

test('he follows a guest that moves, at a run after 0.7 s, and stops where it was if it goes', () => {
  const w = newWorld()
  // Even if it is only a step ahead of him all the way.
  w.guest = guest(w.x + 10); goUse(w, 'guest')
  const flee = () => { const x = w.x; tick(w); if (w.guest!.at < 1500) w.guest = { ...w.guest!, at: Math.min(1500, w.guest!.at + w.x - x) } }
  for (let t = 0; t < 640; t += 16) flee()
  assert.equal(w.mode, 'walk')
  for (let t = 0; t < 320; t += 16) flee()
  assert.equal(w.mode, 'run')
  while (w.guest!.at < 1500) flee()
  until(w, () => w.reacted.guest !== undefined); assert.equal(w.x, 1500)

  w.guest = guest(1300); goUse(w, 'guest'); run(w, 300)
  w.guest = null; until(w, () => !w.goal && w.mode === 'stand')
  assert.equal(w.reacted.guest !== undefined && w.used.guest, 1)
})

test('every frame he can be in is drawn', async () => {
  const { default: tho } = await import('../src/house/art/tho.json', { with: { type: 'json' } })
  const w = newWorld(), seen = new Set<string>()
  const see = (push: -1 | 0 | 1) => { for (let t = 0; t < 4000; t += 16) { tick(w, push); seen.add(frameOf(w, false)) } }
  see(0); see(1); goUse(w, 'printer'); see(0)
  assert.deepEqual([...seen].sort(), Object.keys(tho).sort())
})
