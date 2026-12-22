import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, learn } from '../src/house/game/learn.ts'
import { hide, HIDES } from '../src/house/game/places.ts'
import { WALK } from '../src/house/layout.ts'
import { goUse } from '../src/house/world.ts'
import { NEAR, PHONE, Play } from './game/play.ts'

const known = () => { let n = fresh(); for (let i = 0; i < 4; i++) n = learn(n, ['plush', 'umbrella']); return n }

test('she is never drawn into the room he is in', () => {
  for (let seed = 0; seed < 60; seed++) {
    const p = new Play(seed, known())
    p.theft()
    let place: unknown = null
    for (let i = 0; i < 9000 && p.g.found < 4; i++) {
      p.frame()
      const { phase, next } = p.g
      if (next !== place && next && next !== 'double' && next !== 'home' && phase !== 'hidden') {
        const h = hide(next), x = p.w.x
        const inside = HIDES.filter((o) => o.room === h.room).length > 0 && p.w.lane === p.lane(h.room) && x >= p.from(h.room) && x < p.to(h.room)
        assert.ok(!inside, `seed ${seed}: ${next} while he is there`)
      }
      place = next
      if (p.w.guest && !p.w.goal && p.w.mode === 'stand') goUse(p.w, 'sparkle')
    }
    assert.equal(p.g.found, 4)
  }
})

test('the double can be caught from both sides and any distance with one arrow, and by a tap', () => {
  for (const side of [-1, 1] as const) for (let x = WALK.upper.min + 120; x <= WALK.upper.max - 120; x += 90) for (const tap of [false, true]) for (const size of [NEAR, PHONE]) {
    const p = new Play(x)
    p.size = size
    p.double(x)
    const twin = p.g.twin!
    twin.x = Math.max(WALK.upper.min, Math.min(WALK.upper.max, x + side * (30 + (x % 200))))
    if (Math.abs(twin.x - x) < 26) continue
    p.frame()
    if (tap) { goUse(p.w, 'sparkle'); p.until(() => p.g.found === 5, 0, 12000) }
    else p.until(() => p.g.found === 5, side, 12000)
    assert.equal(p.w.say?.text, 'I do your walk better.')
  }
})
