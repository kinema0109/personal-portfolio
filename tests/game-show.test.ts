import assert from 'node:assert/strict'
import test from 'node:test'
import { COLOURS } from '../src/house/game/game.ts'
import { fresh } from '../src/house/game/learn.ts'
import { HOME, SEER, spotOf } from '../src/house/game/places.ts'
import { secondTho, show, type Pins } from '../src/house/game/show.ts'
import { place, STOREY } from '../src/house/layout.ts'
import { goUse } from '../src/house/world.ts'
import game from '../src/house/game/game.json' with { type: 'json' }
import { Play } from './game/play.ts'

const range = (name: string, n: number) => Array.from({ length: n }, (_, i) => `${name}${i}`)
const ART = new Set(Object.keys(game.sprites))
const names = (p: Play) => p.last.map((i) => i.sprite)

test('before the theft everything stands as in the approved picture', () => {
  const p = new Play(1); p.frame()
  const { x } = place('workshop')
  assert.deepEqual(p.last.map(({ sprite, x: at, y }) => [sprite, at - x, y - STOREY]).filter(([s]) => s !== 'sit'), [
    ...[139, 155, 171, 187, 203].map((at, i) => [`grey${i}`, at + 6, 112]), ...[386, 397, 408, 419, 430].map((at, i) => [`pot-${COLOURS[i]}`, at + 3, 86])])
  const { x: at, y, layer } = p.last.find((i) => i.sprite === 'sit')!
  assert.deepEqual([at, y, layer], [HOME.box[0] + 8, HOME.box[1] + 18, 'wall'])
  assert.ok(p.last.every((i) => !i.flip && i.home), 'the rooms draw all of it themselves')
})

test('the rooms draw what stands in its place, and nothing else; behind the pots she stands behind them', () => {
  const p = new Play(3), home = () => p.last.filter((i) => i.home).map((i) => i.sprite).sort()
  const greys = range('grey', 5), pots = COLOURS.map((c) => `pot-${c}`)
  p.theft(); p.frame(); assert.deepEqual(home(), greys)
  assert.ok(names(p).indexOf('peek') < names(p).indexOf('pot-red'), 'she covers the pots')
  p.until(() => p.g.phase === 'hidden'); p.g.place = 'umbrella'; p.frame(); assert.deepEqual(home(), greys)
  p.g.place = 'statue'; p.frame(); assert.deepEqual(home(), greys.filter((n) => n !== 'grey3'))
  const q = new Play(8); q.theft(); q.round(); q.until(() => q.g.phase === 'home'); q.walk(SEER.at, 'ground'); q.run(9000)
  assert.deepEqual(q.last.filter((i) => i.home).map((i) => i.sprite).sort(), [...pots, 'sit'].sort())
})

test('what is on the stairs or upstairs is behind the rails, what is on the ground floor is not', () => {
  for (let seed = 1; seed < 5; seed++) {
    const p = new Play(seed), frame = p.frame.bind(p), seen = new Set<string>()
    p.frame = (push = 0) => {
      frame(push)
      for (const i of p.last) if (i.layer !== 'wall' && !/^pop|-up$|^jump/.test(i.sprite)) { if (i.y < STOREY) { seen.add(i.layer); assert.ok(i.up, `${i.sprite} at ${i.y}`) } else if (i.y === STOREY + 231 && !i.sprite.startsWith('pot')) assert.ok(!i.up, `${i.sprite} at ${i.y}`) }
    }
    p.theft(); p.round(); p.walk(700, 'upper'); p.run(3000)
    assert.ok(seen.has('row') && seen.has('she'))
  }
})

test('in whole rounds only names of the art file are used, and every one of them', () => {
  const seen = new Set<string>(), marks = new Set<string>()
  for (let seed = 0; seed < 14; seed++) {
    const p = new Play(seed), frame = p.frame.bind(p)
    p.frame = (push = 0) => { frame(push); for (const i of p.last) (i.sprite.startsWith('mark-') ? marks : seen).add(i.sprite) }
    for (let round = 0; round < 3; round++) {
      if (round) { goUse(p.w, 'sparkle'); p.until(() => p.g.phase === 'run') } else p.theft()
      while (p.g.found < 5) {
        p.until(() => p.g.phase === 'hidden')
        if (p.w.guest && p.w.lane === p.w.guest.lane && p.g.place !== 'double') {
          // Past her once, so that her eyes go both ways.
          const { box: [x, , w] } = p.w.guest, over = x + w / 2 + (p.w.x < x ? 30 : -30)
          p.walk(Math.max(20, over), p.w.guest.lane); p.run(100)
        }
        p.run(5000); p.find(false)
      }
      p.walk(SEER.at, 'ground'); p.until(() => p.g.notes.painted && p.g.phase === 'home'); p.run(5000); p.run(1000, -1)
    }
  }
  for (const n of seen) assert.ok(ART.has(n), `${n} is not in the art file`)
  assert.deepEqual([...ART].filter((n) => !seen.has(n)), [])
  assert.deepEqual([...marks].sort(), COLOURS.map((c) => `mark-${c}`).sort())
})

test('the tower stands on her head in every frame, the lowest pot first, and leans to the side she comes from', () => {
  const p = new Play(3); p.theft(); p.until(() => p.g.phase === 'run'); p.run(48)
  const pins: Pins = { towerAt: Object.fromEntries(range('run', 6).map((n) => [n, [2, -21]])), sway: Object.fromEntries(range('run', 6).map((n) => [n, [0, 0, 1, 2, 3]])), headAt: {} }
  const list = show(p.g, p.w, pins), her = list.find((i) => i.sprite.startsWith('run'))!, pots = list.filter((i) => i.sprite.startsWith('pot-'))
  assert.equal(her.flip, true)
  assert.deepEqual(pots.map((i) => [i.sprite, i.x - her.x, i.y - her.y]), COLOURS.map((c, k) => [`pot-${c}`, -2 - [0, 0, 1, 2, 3][k], -21 - 8 * k]))
  p.w.calm = true
  assert.ok(show(p.g, p.w, pins).filter((i) => i.sprite.startsWith('pot-')).every((i) => i.x - her.x === -2), 'it sways with reduced motion')
})

test('her run changes frame every 7 units, the march five times a second, the tails swing 1, 0, 2, 0 against his step', () => {
  const p = new Play(3); p.theft(); p.until(() => p.g.phase === 'run')
  const her = (went: number) => { p.g.run!.went = went; return show(p.g, p.w, game).find((i) => i.sprite.startsWith('run'))!.sprite }
  assert.deepEqual([0, 6.9, 7, 41, 42].map(her), ['run0', 'run0', 'run1', 'run5', 'run0'])
  const q = new Play(1); q.double(900); const twin = q.g.twin!
  const tails = (mode: 'walk' | 'run', walked: number) => { Object.assign(twin, { mode, walked }); return show(q.g, q.w, game).find((i) => i.sprite.startsWith('double'))!.sprite }
  assert.deepEqual([0, 10, 20, 30, 40].map((d) => tails('walk', d)), ['double1', 'double0', 'double2', 'double0', 'double1'])
  assert.deepEqual([0, 18, 36, 54, 72].map((d) => tails('run', d)), ['double1', 'double0', 'double2', 'double0', 'double1'])
  const m = new Play(2); m.theft(); m.round(); m.walk(SEER.at, 'ground'); m.until(() => m.g.march !== null); m.run(3000)
  const first = [0, 200, 400].map((t) => { m.w.now = 1e6 + t; m.w.mode = 'walk'; return show(m.g, m.w, game).find((i) => i.sprite.startsWith('fig0'))!.sprite })
  assert.deepEqual(first, ['fig0a', 'fig0b', 'fig0a'])
})

test('while she is out her place in the cabinet is empty', () => {
  const p = new Play(3); p.theft(); assert.ok(!names(p).some((n) => n.startsWith('sit')))
  p.until(() => p.g.phase === 'hidden'); p.g.place = 'umbrella'; p.frame(); assert.ok(!names(p).some((n) => /^(sit|plush)/.test(n)))
})

test('her eyes follow him within 50 units and she gives herself away now and then; with reduced motion she is still', () => {
  const p = new Play(3); p.theft(); p.until(() => p.g.phase === 'hidden')
  p.g.place = 'plush'
  const { box: [x, , w], lane } = spotOf('plush'), middle = x + w / 2, look = () => show(p.g, p.w, { towerAt: {}, sway: {}, headAt: {} }).find((i) => i.sprite.startsWith('plush'))!
  p.w.lane = lane
  p.w.x = middle - 50; assert.equal(look().sprite, 'plushL'); p.w.x = middle + 50; assert.equal(look().sprite, 'plushR')
  assert.deepEqual([look().x, look().y], [place('study').x, STOREY])
  p.w.calm = true; assert.equal(look().sprite, 'plush0'); p.w.calm = false
  p.w.x = middle + 51
  const seen = new Set<string>(); for (let i = 0; i < 400; i++) { p.g.now += 16; seen.add(look().sprite) }
  assert.deepEqual([...seen].sort(), ['plush0', 'plush1'])
})

test('the double is Thọ himself with something on his head, mirrored with him', () => {
  const p = new Play(1); p.double(900)
  p.g.twin!.x = 1000; p.run(160, 1)
  const at = (face: 1 | -1) => {
    p.g.twin!.face = face
    const pins: Pins = { towerAt: {}, sway: {}, headAt: Object.fromEntries(range('walk', 8).map((n) => [n, [30, 4]])) }
    return show(p.g, p.w, pins).find((i) => i.sprite.startsWith('double'))!
  }
  const x = Math.round(p.g.twin!.x)
  // Column 30 of his cell is 6 in front of his foot; row 4 is 69 above the floor.
  assert.deepEqual([at(1).x - x, at(1).y, at(1).flip], [6, 231 - 69, false]); assert.deepEqual([at(-1).x - x, at(-1).flip], [-6, true])
  const second = secondTho(p.g, p.w)!
  assert.equal(second.mode, 'walk'); assert.equal(second.lane, 'upper'); assert.equal(second.now, p.w.now)
  assert.equal(secondTho(new Play(1, fresh()).g, p.w), null)
})
