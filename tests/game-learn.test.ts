import assert from 'node:assert/strict'
import test from 'node:test'
import { draw, fresh, learn, odds, pack, seeded, unpack, usual, type Notes } from '../src/house/game/learn.ts'
import { mean, table } from './game/simulate.ts'
import { HIDES, IDS, type PlaceId } from '../src/house/game/places.ts'

const total = (o: Record<PlaceId, number>) => IDS.reduce((sum, id) => sum + o[id], 0)
const search = (notes: Notes, order: PlaceId[], times: number) => { for (let i = 0; i < times; i++) notes = learn(notes, order); return notes }

test('without any search every allowed place is as likely as the next, the others are at 0', () => {
  const o = odds(fresh(), ['umbrella', 'plush', 'flower'])
  assert.deepEqual([o.umbrella, o.plush, o.flower].map((p) => +p.toFixed(9)), [0.333333333, 0.333333333, 0.333333333])
  assert.equal(o.statue, 0)
})

test('the odds sum to 1 and only what is not allowed is at 0, whatever was learnt', () => {
  const random = seeded(5)
  let notes = fresh()
  for (let i = 0; i < 3000; i++) {
    notes = learn(notes, IDS.filter(() => random() < 0.6).sort(() => random() - 0.5))
    const allowed = IDS.filter(() => random() < 0.7)
    if (!allowed.length) continue
    const o = odds(notes, allowed)
    assert.ok(Math.abs(total(o) - 1) < 1e-9)
    for (const id of IDS) assert.equal(o[id] > 0, allowed.includes(id), id)
  }
})

test('where he looks first she hides least, and where he never looks most', () => {
  const o = odds(search(fresh(), ['umbrella', 'plush', 'statue', 'book'], 6), IDS)
  assert.ok(o.umbrella < o.plush && o.plush < o.statue && o.statue < o.book && o.book < o.flower)
})

test('a place he looked at twice counts by its first turn only', () => {
  assert.deepEqual(learn(fresh(), ['plush', 'book', 'plush', 'statue']).losses, learn(fresh(), ['plush', 'book', 'statue']).losses)
})

test('old searches fade, so a new habit replaces an old one', () => {
  const o = odds(search(search(fresh(), ['umbrella', 'plush'], 20), ['book', 'statue'], 20), IDS)
  assert.ok(o.book < o.umbrella)
})

test('learning leaves the notes it was given alone', () => {
  const notes = fresh(), before = JSON.stringify(notes)
  learn(notes, ['book'])
  assert.equal(JSON.stringify(notes), before)
})

test('drawing follows the odds, and never gives a place at 0', () => {
  const o = odds(search(fresh(), ['umbrella'], 3), ['umbrella', 'plush', 'book']), random = seeded(1)
  const seen = Object.fromEntries(IDS.map((id) => [id, 0]))
  for (let i = 0; i < 20000; i++) seen[draw(o, random)]++
  for (const id of IDS) assert.ok(Math.abs(seen[id] / 20000 - o[id]) < 0.012, id)
  for (const end of [0, 1 - 2 ** -53]) assert.ok(o[draw(o, () => end)] > 0)
})

test('the same seed gives the same draws, another seed others', () => {
  const ten = (n: number) => { const r = seeded(n); return Array.from({ length: 10 }, r) }
  assert.deepEqual(ten(7), ten(7)); assert.notDeepEqual(ten(7), ten(8))
  assert.ok(ten(0).every((v) => v >= 0 && v < 1))
})

test('she names a room only after four searches, of which at least half began there', () => {
  assert.equal(usual(fresh()), null)
  assert.equal(usual(search(fresh(), ['plush'], 3)), null)
  assert.deepEqual(usual(search(fresh(), ['plush'], 4)), { room: 'study', always: true })
  assert.deepEqual(usual(search(search(fresh(), ['plush'], 2), ['book'], 2)), { room: 'study', always: false })
  assert.equal(usual(search(search(search(fresh(), ['plush'], 2), ['book'], 2), ['flower'], 1)), null)
  // Two places in one room are the same room.
  assert.deepEqual(usual(search(search(fresh(), ['statue'], 2), ['parcel'], 2)), { room: 'workshop', always: true })
})

test('notes come back from storage as they went in', () => {
  const notes = { ...search(fresh(), ['plush', 'book'], 7), painted: true }
  assert.deepEqual(unpack(pack(notes)), notes)
  assert.ok(pack(notes).length < 500)
})

test('nothing, broken, foreign or old data gives fresh notes, never an exception', () => {
  const good = JSON.parse(pack(search(fresh(), ['plush'], 4)))
  const bad = [null, '', '{', 'null', '7', '"x"', '[]', '{}', JSON.stringify({ ...good, v: 0 }), JSON.stringify({ ...good, v: 2 }), JSON.stringify({ ...good, losses: null }), JSON.stringify({ ...good, losses: { ...good.losses, plush: null } }),
    JSON.stringify({ ...good, losses: { plush: 1 } }), JSON.stringify({ ...good, losses: { ...good.losses, plush: 'much' } }), JSON.stringify({ ...good, losses: { ...good.losses, plush: -1 } }),
    JSON.stringify({ ...good, losses: { ...good.losses, plush: 1e9 } }), JSON.stringify({ ...good, firsts: { study: 99 } }), JSON.stringify({ ...good, firsts: [] }), JSON.stringify({ ...good, searches: 1.5 }),
    JSON.stringify({ ...good, searches: -1 }), JSON.stringify({ ...good, painted: 'yes' }), pack(good).slice(0, 40), '{"__proto__":{"v":1}}']
  for (const text of bad) assert.deepEqual(unpack(text), fresh(), String(text))
  assert.deepEqual(unpack(JSON.stringify({ ...good, more: 1 })), unpack(JSON.stringify(good)), 'what it does not know it leaves out')
})

test('nine places', () => { assert.equal(HIDES.length, 9); assert.equal(new Set(IDS).size, 9) })

test('against a habit she clearly beats chance, without one she loses nothing, and after a new habit she recovers', () => {
  const t = Object.fromEntries(table(300).map((v) => [v.name, v]))
  for (const name of ['near first', 'upstairs first', 'garden first']) {
    const { learns, luck } = t[name]
    assert.ok(mean(learns) > mean(luck) * 1.25, `${name}: ${mean(learns)} against ${mean(luck)}`)
    assert.ok(mean(learns.slice(1)) > mean(luck.slice(1)) * 1.3, name)
  }
  assert.ok(mean(t['at random'].learns) > mean(t['at random'].luck) * 0.95)
  const { learns, luck } = t['new habit after round 5']
  assert.ok(learns[5] < learns[4], 'the change should cost her something')
  assert.ok(mean(learns.slice(7)) > mean(luck.slice(7)) * 1.2, `${learns}`)
})
