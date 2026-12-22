import assert from 'node:assert/strict'
import test from 'node:test'
import { DOUBLE, guestAt, HIDES, HOME, spotOf } from '../src/house/game/places.ts'
import { FLOOR, place, STOREY, top, WALK } from '../src/house/layout.ts'
import { goUse, nearest, newWorld, step, things } from '../src/house/world.ts'

test('every place lies in its room, and he stands beside it, not in front of it', () => {
  for (const h of HIDES) {
    const room = place(h.room), s = spotOf(h.id)
    assert.ok(h.box[0] >= 0 && h.box[0] + h.box[2] <= room.w && h.box[1] >= 0 && h.box[1] + h.box[3] <= STOREY, h.id)
    assert.ok(s.at >= WALK[s.lane].min && s.at <= WALK[s.lane].max, h.id)
    const middle = h.box[0] + h.box[2] / 2
    // What hangs higher than his head he may also stand right under.
    if (h.box[1] + h.box[3] > FLOOR - 71) assert.ok(h.at < h.box[0] || h.at > h.box[0] + h.box[2], `${h.id}: he hides it`)
    if (middle !== h.at) assert.equal(Math.sign(middle - h.at), h.face, `${h.id}: he looks away`)
    assert.equal(s.box[1], h.box[1] + top(room.lane))
    assert.ok(h.label && h.heard && h.line, h.id)
  }
})

test('from every standing place, and from 14 units off it, Enter means her', () => {
  for (const h of [...HIDES.map((p) => spotOf(p.id)), HOME]) for (const off of [-14, 0, 14]) {
    const w = newWorld()
    w.guest = h; w.lane = h.lane; w.x = h.at + off
    assert.equal(nearest(w), 'sparkle', h.label)
  }
})

test('he walks to every place, uses it, looks at it and she says her line', () => {
  for (const h of [...HIDES.map((p) => spotOf(p.id)), HOME]) {
    const w = newWorld()
    w.guest = h; goUse(w, 'sparkle')
    for (let i = 0; i < 4000 && !w.reacted.sparkle; i++) step(w, 16, 0)
    assert.equal(w.x, h.at); assert.equal(w.face, h.face); assert.equal(w.say?.text, h.say)
  }
})

test('in the golden field she takes the place of that picture', () => {
  assert.equal(spotOf('picture').instead, 'picture-2')
  const w = newWorld(); w.guest = spotOf('picture')
  assert.equal(things(w).at(-1), w.guest)
})

test('beside the double he stands on the side he comes from, close but never in him', () => {
  for (const [him, me] of [[600, 700], [700, 600]]) {
    const s = guestAt(him, me)
    assert.equal(s.at, him + Math.sign(me - him) * 26); assert.equal(s.face, Math.sign(him - me)); assert.equal(s.label, DOUBLE.label); assert.equal(s.lane, 'upper')
  }
})
