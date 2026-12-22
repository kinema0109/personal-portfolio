import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, learn } from '../../src/house/game/learn.ts'
import { NEAR, PHONE, Play } from './play.ts'

const known = () => { let n = fresh(); for (let i = 0; i < 4; i++) n = learn(n, ['plush', 'umbrella']); return n }

/** Every third seed, so that the parts can run side by side. */
export const patience = (part: number) => test(`not found for 70 seconds she comes out, crosses the view and hides near him; twice a round, once before the first find (part ${part + 1})`, () => {
  for (let seed = part; seed < 25; seed += 3) {
    const p = new Play(seed, known())
    p.size = seed % 2 ? PHONE : NEAR
    p.theft(); p.until(() => p.g.phase === 'hidden')
    const first = p.g.place
    p.waiting = true; p.run(120000); assert.equal(p.g.place, first, 'time behind an open panel counted')
    p.waiting = false; p.run(69000); assert.equal(p.g.place, first)
    let crossed = 0
    p.until(() => { if (p.last.some((i) => i.sprite.startsWith('run'))) crossed++; return p.g.phase === 'hidden' && p.g.place !== first })
    assert.ok(crossed > 20, `seed ${seed}: seen for ${crossed} frames`)
    const second = p.g.place
    p.run(100000); assert.equal(p.g.place, second, 'came out twice before the first find')
    p.find(false); p.until(() => p.g.phase === 'hidden')
    const third = p.g.place
    p.run(80000); assert.notEqual(p.g.place, third)
    p.until(() => p.g.phase === 'hidden')
    const fourth = p.g.place
    p.run(100000); assert.equal(p.g.place, fourth)
    p.round(); assert.equal(new Set(p.g.used).size, p.g.used.length)
  }
})

