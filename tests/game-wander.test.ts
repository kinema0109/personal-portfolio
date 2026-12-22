import test from 'node:test'
import { fresh, learn } from '../src/house/game/learn.ts'
import { goUse, walkTo } from '../src/house/world.ts'
import { NEAR, PHONE, Play, WHOLE } from './game/play.ts'

const known = () => { let n = fresh(); for (let i = 0; i < 4; i++) n = learn(n, ['plush', 'umbrella']); return n }

test('he wanders, turns round, takes the stairs, leaves pages open: every frame holds and every round can still be won', () => {
  for (let seed = 0; seed < 40; seed++) {
    const p = new Play(seed, seed % 2 ? known() : fresh(), seed % 5 === 4), r = p.g.random
    p.theft()
    for (let i = 0; i < 25; i++) {
      p.size = [NEAR, PHONE, WHOLE][(seed + (i >> 3)) % 3]
      const what = (seed * 31 + i * 7) % 6
      if (what === 0) goUse(p.w, 'sparkle')
      else if (what === 1) goUse(p.w, ['seer', 'lamp', 'upstairs', 'downstairs'][i % 4])
      else if (what === 2) { p.waiting = true; p.run(4000); p.waiting = false }
      else if (what === 3) p.run(900, i % 2 ? 1 : -1)
      else walkTo(p.w, (seed * 97 + i * 311) % 1600, i % 2 ? 'upper' : 'ground')
      p.run(((seed + i) * 137) % 3500)
      if (i === 12) p.w.calm = !p.w.calm
    }
    while (p.g.found < 5 && p.g.phase !== 'home') p.find(false)
    void r
  }
})

