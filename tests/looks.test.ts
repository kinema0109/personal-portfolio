import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import test from 'node:test'
import type { Look, Pen } from '../src/house/draw.ts'
import { PLACES, top } from '../src/house/layout.ts'
import { newTalk } from '../src/house/robot.ts'
import { isOn, newWorld, SPOTS } from '../src/house/world.ts'

// The rooms' looks import pictures and JSON as Vite gives them: here a picture is only its name.
registerHooks({
  resolve: (name, context, next) => next(/^\.{1,2}\/.*\/?look$/.test(name) ? `${name}.ts` : name, context),
  load: (url, context, next) => url.endsWith('.png') ? { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(url)}` }
    : url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: `export default ${readFileSync(new URL(url), 'utf8')}` } : next(url, context),
})
const { LOOKS } = (await import('../src/house/rooms/looks.ts')) as { LOOKS: Record<string, Look> }

/** Everything a room draws at one moment, as a list: `used` was used `ago` ms before. */
function drawn(look: Look, at: { t?: number; still?: boolean; blue?: boolean; lit?: string; used?: string; ago?: number; out?: string }, what: 'draw' | 'over' | 'running' = 'draw') {
  const { t = 0, still = false, used, ago = 0 } = at, out: string[] = [], w = newWorld()
  if (used) w.used[used] = 1
  const note = (kind: string) => (...a: unknown[]) => {
    const name = a.find((v) => typeof v === 'string' && v in look.sprites!.at)
    assert.ok(name, `${kind}(${a}) names no sprite`)
    out.push([kind, ...a].join())
    for (const v of a) assert.ok(typeof v !== 'number' || Number.isInteger(v), `${kind}(${a}) is off the pixels`)
  }
  const since = (id: string) => (id === used ? ago : Infinity)
  look[what]?.({
    t, now: t, still, blue: at.blue ?? false, lit: at.lit ?? null, on: (id) => isOn(w, id), drawer: newTalk().drawer, since, answer: (id) => (still ? Infinity : since(id)), home: (n) => n !== at.out,
    man: { x: 100, y: 190 }, warm: (a) => out.push(`warm,${a}`), put: note('put'), add: note('add'), thing: (_, ...a) => note('put')(...a), rim: (id, ...a) => { if (id === at.lit) note('rim')(id, ...a) },
  } satisfies Pen)
  return out.join(' ')
}
const all = (look: Look, at: Parameters<typeof drawn>[1]) => (['draw', 'over', 'running'] as const).map((w) => drawn(look, at, w)).join(' | ')

test('every thing answers when he uses it: at once, and before anything opens', () => {
  for (const s of SPOTS) {
    // The stairs carry him off, a pylon switches the X-ray, a lamp the light; the robot nods and the Seer speaks.
    if (s.go || s.opens === 'xray' || LOOKS[s.room].light?.by === s.id) continue
    const look = LOOKS[s.room], rest = all(look, {})
    const times = Array.from({ length: 23 }, (_, i) => i * 20)
    assert.ok(times.some((ago) => all(look, { used: s.id, ago }) !== rest), `${s.id} does not answer`)
    // Reduced motion: what opens nothing still shows that it was used.
    if (!s.opens) assert.ok(s.say || times.some((ago) => all(look, { used: s.id, ago, still: true }) !== all(look, { still: true })), `${s.id} does not answer with reduced motion`)
  }
})

test('every thing gets its rim while it is pointed at', () => {
  for (const s of SPOTS) if (!s.go) {
    const look = LOOKS[s.room], [x, y, w, h] = s.box, p = PLACES.find((q) => q.id === s.room)!
    let seen = 0
    const pen = { t: 0, now: 0, still: false, blue: false, lit: s.id, on: () => true, drawer: newTalk().drawer, since: () => Infinity, answer: () => Infinity, home: () => true, man: { x: 0, y: 0 }, warm() {}, put() {}, add() {}, rim: (id: string, n: string) => see(id, n), thing: (id: string, n: string) => see(id, n) }
    const see = (id: string, n: string) => {
      if (id !== s.id) return
      seen++
      const [, , sw, sh, sx, sy] = look.sprites!.at[n]
      const up = y - top(p.lane)
      assert.ok(sx + p.x < x + w && sx + sw + p.x > x && sy < up + h && sy + sh > up, `${s.id}: ${n} lies beside its button`)
    }
    look.draw!(pen)
    assert.ok(seen, `${s.id} gets no rim`)
  }
})

test('with reduced motion nothing moves by itself, and at clock 0 the house is the same picture', () => {
  for (const p of PLACES) for (const what of ['draw', 'running'] as const) assert.equal(drawn(LOOKS[p.id], { still: true }, what), drawn(LOOKS[p.id], {}, what), p.id)
})

test('every room lives, at any time, with sprites that exist and on whole pixels', () => {
  for (const p of PLACES) {
    const seen = new Set<string>()
    for (let t = 0; t < 40000; t += 37) { seen.add(drawn(LOOKS[p.id], { t })); drawn(LOOKS[p.id], { t, blue: true }); drawn(LOOKS[p.id], { t }, 'running') }
    assert.ok(seen.size > 1, `${p.id} stands still`)
    for (const s of SPOTS) if (s.room === p.id) for (let ago = 0; ago < 3000; ago += 23) all(LOOKS[p.id], { t: 5000 + ago, used: s.id, ago })
  }
})

test('the study and the workshop leave out what the small game has taken', () => {
  for (const [room, name, sprite] of [['study', 'sit', 'sparkle'], ['workshop', 'pot-red', 'pot-red'], ['workshop', 'grey3', 'grey3']]) {
    assert.ok(drawn(LOOKS[room], {}).includes(`put,${sprite}`), `${room} without its ${sprite}`)
    assert.ok(!drawn(LOOKS[room], { out: name }).includes(`put,${sprite}`), `${room} still draws ${sprite}`)
  }
})
