import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, learn, usual } from '../src/house/game/learn.ts'
import { oddsNow, T } from '../src/house/game/game.ts'
import { hide, IDS, LINES, SEER, type PlaceId } from '../src/house/game/places.ts'
import { STAIRS, type RoomId } from '../src/house/layout.ts'
import { goUse } from '../src/house/world.ts'
import { NEAR, PHONE, Play, WHOLE } from './game/play.ts'

const known = () => { let n = fresh(); for (let i = 0; i < 4; i++) n = learn(n, ['plush', 'umbrella']); return n }

test('nothing happens before he has walked 60 units, upstairs, far off, or while something is open', () => {
  const p = new Play(1)
  p.run(5000); assert.equal(p.g.phase, 'before')
  p.waiting = true; p.run(3000, 1); assert.equal(p.g.phase, 'before')
  p.waiting = false; p.frame(); assert.equal(p.g.phase, 'theft')
  const q = new Play(1); q.w.x = 700; q.run(3000, -1); assert.equal(q.g.phase, 'before')
  const r = new Play(1); r.w.x = 1100; r.w.lane = 'upper'; r.run(3000, 1); assert.equal(r.g.phase, 'before')
})

test('the theft: five pots onto her head, the Seer speaks, she runs off to the left past him', () => {
  const p = new Play(3)
  p.theft(); p.until(() => p.g.phase === 'run')
  assert.ok(p.g.pots.every((q) => q.where === 'head')); assert.equal(p.w.say?.text, LINES.theft); assert.equal(p.w.say?.who, SEER.id)
  const xs: number[] = []
  while (p.g.phase === 'run') { p.frame(); const her = p.last.find((i) => i.sprite.startsWith('run')); if (her) xs.push(her.x) }
  assert.ok(xs[0] > p.w.x && xs.at(-1)! < p.w.x, 'she did not pass him')
  assert.ok(xs.every((x, i) => i === 0 || x <= xs[i - 1]))
  p.until(() => p.g.phase === 'hidden')
  assert.ok(p.g.marks.length === 13 && p.g.marks.every((m) => m.colour === 'blue'))
})

test('a new visitor finds her first in the hall, the study or the garden, about as often in each', () => {
  const rooms: Partial<Record<RoomId, number>> = {}
  for (let seed = 0; seed < 90; seed++) {
    const p = new Play(seed); p.theft(); p.until(() => p.g.phase === 'hidden')
    const { room } = hide(p.g.place as PlaceId); rooms[room] = (rooms[room] ?? 0) + 1
  }
  assert.deepEqual(Object.keys(rooms).sort(), ['garden', 'hall', 'study'])
  for (const n of Object.values(rooms)) assert.ok(n > 15, JSON.stringify(rooms))
})

test('she takes her place out of sight, or six seconds later at the latest', () => {
  for (let seed = 0; seed < 40; seed++) {
    const p = new Play(seed); p.size = seed % 2 ? WHOLE : NEAR
    p.theft(); p.until(() => p.g.phase === 'away')
    const since = p.w.now, view = p.view(), [x, , w] = spotBox(p)
    p.until(() => p.g.phase === 'hidden')
    const inView = x + w > view.x && x < view.x + view.w
    if (inView) assert.ok(p.w.now - since <= 6050 && p.w.now - since > 5900, `${p.w.now - since}`)
    else assert.ok(p.w.now - since < 50)
  }
})
const spotBox = (p: Play) => { const h = hide(p.g.next as PlaceId); return [p.from(h.room) + h.box[0], h.box[1], h.box[2]] }

test('the X-ray shows the odds of the draw while she hides, and only then', () => {
  const p = new Play(4, known())
  assert.equal(oddsNow(p.g), null)
  p.theft(); p.until(() => p.g.phase === 'run'); assert.equal(oddsNow(p.g), null)
  p.until(() => p.g.phase === 'hidden')
  const o = oddsNow(p.g)!
  assert.ok(Math.abs(IDS.reduce((s, id) => s + o[id], 0) - 1) < 1e-9)
  assert.equal(o.statue, 0); assert.equal(o.parcel, 0); assert.ok(o[p.g.place as PlaceId] > 0)
  p.find(false); p.until(() => p.g.phase === 'run'); assert.equal(oddsNow(p.g), null)
})

test('what he looks at on the way is noted in order; where he stands already is not a look', () => {
  const p = new Play(2, known())
  p.theft(); p.until(() => p.g.phase === 'hidden')
  p.g.place = 'flower'; p.g.search.order = []
  p.walk(1000, 'ground'); p.walk(800, 'ground'); p.run(400)
  assert.deepEqual(p.g.search.order.slice(-2), ['umbrella', 'plush'])
  const q = new Play(2)
  q.theft(); q.find(false); q.until(() => q.g.phase === 'hidden'); q.run(2000)
  assert.deepEqual(q.g.search.order, [], 'she has just left him there')
})

test('the double keeps his distance, copies his hand, and stays where he is when Thọ goes down', () => {
  const p = new Play(1); p.double(900)
  const twin = p.g.twin!
  twin.x = 1000; p.run(300, 1)
  assert.ok(Math.abs(twin.x - p.w.x - 100) < 0.01); assert.equal(twin.mode, 'walk'); assert.equal(twin.face, 1)
  p.run(300, -1); assert.ok(Math.abs(twin.x - p.w.x - 100) < 0.01); assert.equal(twin.face, -1)
  p.until(() => p.w.lane === 'upper' && Math.abs(p.w.x - STAIRS.top) < 3, p.w.x > STAIRS.top ? -1 : 1)
  goUse(p.w, 'downstairs'); p.until(() => p.w.lane === 'ground')
  const { x } = twin
  p.run(2000, 1); assert.equal(twin.x, x); assert.equal(twin.mode, 'stand')
  p.find(true); assert.equal(p.g.found, 5)
})

test('on the screen of a phone and of a desk the double comes into view', () => {
  for (const size of [PHONE, NEAR]) for (const x of [450, 900, 1480]) {
    const p = new Play(x); p.size = size; p.double(x)
    p.run(9000)
    const v = p.view()
    assert.ok(p.g.twin!.x - 12 >= v.x && p.g.twin!.x + 12 <= v.x + v.w, `${size.w} at ${x}: ${p.g.twin!.x} in ${v.x}..${v.x + v.w}`)
  }
})

test('the pots follow him along his way, also on the stairs, and stand still when he does', () => {
  const p = new Play(6)
  p.theft(); for (let i = 0; i < 4; i++) p.find(false)
  p.walk(700, 'ground'); p.walk(700, 'upper'); p.run(1200)
  const row = () => p.last.filter((i) => i.layer === 'row').map((i) => i.x).sort((a, b) => a - b)
  const xs = row()
  assert.ok(xs.length >= 3 && xs.length === p.g.row.length); assert.ok(xs.every((x, i) => x > p.w.x + 15 && (i === 0 || x > xs[i - 1])), `${xs} behind ${p.w.x}`)
  p.run(3000); assert.deepEqual(row(), xs)
})

test('the pots go home when he passes the Seer, also some of them, and he may leave in the middle', () => {
  const p = new Play(8)
  p.theft(); p.find(false); p.find(false)
  p.walk(SEER.at, 'ground'); p.run(400); p.walk(900, 'ground'); p.run(3000)
  const home = p.g.pots.filter((q) => q.where === 'shelf').length
  assert.ok(home >= 1)
  p.walk(SEER.at, 'ground'); p.run(4000)
  assert.equal(p.g.pots.filter((q) => q.where === 'shelf').length, p.g.found)
  assert.equal(p.g.figures.filter((f) => f.painted).length, p.g.found)
  assert.ok(!p.g.notes.painted)
})

test('at a later visit the painted five stand on the shelf and nothing happens until she is used', () => {
  const p = new Play(1, { ...known(), painted: true })
  p.run(6000, 1); p.run(200000)
  assert.equal(p.g.phase, 'home'); assert.equal(p.last.filter((i) => /^fig\d$/.test(i.sprite)).length, 5)
  goUse(p.w, 'sparkle'); p.until(() => p.g.phase === 'run')
  assert.equal(p.w.say?.text, 'You look in the study first. Every time.')
})

test('a new round may begin before the pots are home: they hop back onto her head', () => {
  const p = new Play(5); p.theft(); p.round(); p.until(() => p.g.phase === 'home')
  goUse(p.w, 'sparkle'); p.until(() => p.g.phase === 'run')
  const first = usual(p.g.notes)
  assert.equal(p.w.say?.text, first ? LINES.usual(first) : 'Count to twenty. Slowly.')
  // The sentence is true: "every time" only if it was.
  assert.match(LINES.usual({ room: 'garden', always: true }), /^You look in the garden first\. Every time\.$/)
  assert.match(LINES.usual({ room: 'garden', always: false }), /^You look in the garden first\. I noticed\.$/)
  assert.ok(p.g.pots.every((q) => q.where === 'head')); p.round(); assert.equal(p.g.found, 5)
})

test('without a pot she never runs: after the double she bows and is gone with a puff, and sits at home once nobody sees it', () => {
  for (const calm of [false, true]) {
    const p = new Play(5, fresh(), calm); p.double(900); p.find(true)
    const seen: string[] = []
    p.until(() => { const her = p.last.find((i) => i.layer === 'she' && !/^(pop|double)/.test(i.sprite)); if (her) seen.push(her.sprite); return p.g.phase === 'home' })
    assert.deepEqual([...new Set(seen)], ['bow'])
    assert.ok(p.log.join().endsWith('caught,away,home'), p.log.slice(-4).join())
  }
})

test('with reduced motion she stands at the edge for 1.2 s and is gone; nothing hops or sways', () => {
  const p = new Play(3, known(), true)
  p.until(() => p.g.phase !== 'before', -1); assert.equal(p.g.phase, 'edge')
  const from = p.w.now, v = p.view(), her = p.last.find((i) => i.sprite === 'stand0')!
  assert.ok(Math.min(her.x - v.x, v.x + v.w - her.x) < 30)
  p.until(() => p.g.phase === 'away'); assert.ok(Math.abs(p.w.now - from - T.edge) < 40)
  p.round()
  p.walk(SEER.at, 'ground'); p.run(100); assert.ok(p.g.figures.every((f) => f.where === 'row'))
  assert.ok(!p.log.includes('run') && !p.log.includes('leap'))
  const still = JSON.stringify(p.last); p.run(5000); assert.equal(JSON.stringify(p.last), still)
})
