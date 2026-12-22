import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { guess, look, type Stroke } from '../src/house/seer/guess.ts'
import { WORDS } from '../src/house/seer/net.ts'

const known = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/seer-500.json.gz', import.meta.url))).toString()) as { words: number[]; strokes: Stroke[][]; sees: string; says: number[][] }
const sees = Uint8Array.from(atob(known.sees), (c) => c.charCodeAt(0))

test('he sees what the training saw: 500 drawings', () => {
  assert.equal(known.strokes.length, 500)
  known.strokes.forEach((s, i) => look(s)!.forEach((v, c) => assert.ok(Math.abs(v * 255 - sees[i * 784 + c]) <= 0.51, `drawing ${i}, cell ${c}`)))
})

test('he says what PyTorch says, within 0.001: 500 drawings', () => {
  let worst = 0
  known.strokes.forEach((s, i) => { for (const { word, share } of guess(s)) worst = Math.max(worst, Math.abs(share - known.says[i][WORDS.indexOf(word)])) })
  assert.ok(worst < 0.001, `${worst}`)
})

test('any sheet gets an answer, never an exception', () => {
  const dot: Stroke = [[40, 30]], line: Stroke = [[0, 0], [90, 60]]
  const many: Stroke[] = Array.from({ length: 1000 }, (_, i) => Array.from({ length: 20 }, (_, k) => [(i * 37 + k * 11) % 96, (i * 53 + k * 7) % 72] as const))
  assert.deepEqual(guess([]), [])
  assert.deepEqual(guess([[]]), [])
  assert.deepEqual(guess([[[NaN, 1]]]), [])
  for (const s of [[dot], [line], [dot, line, []], [[[5, 5], [5, 5]] as Stroke], many]) {
    const g = guess(s)
    assert.equal(g.length, 20)
    assert.ok(Math.abs(g.reduce((a, b) => a + b.share, 0) - 1) < 1e-9)
    assert.ok(g.every((a, i) => i === 0 || g[i - 1].share >= a.share))
  }
})

test('where and how big he draws does not matter', () => {
  for (const s of known.strokes.slice(0, 40)) {
    const moved = s.map((k) => k.map(([x, y]) => [x * 0.25 + 13, y * 0.25 - 7] as const)), a = look(s)!, b = look(moved)!
    a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-5))
  }
})

test('a guess takes less than 10 ms', () => {
  for (const s of known.strokes.slice(0, 50)) guess(s)
  // The middle one: other suites run beside this.
  const each = known.strokes.slice(0, 101).map((s) => { const t = performance.now(); guess(s); return performance.now() - t }).sort((a, b) => a - b)[50]
  console.log(`# ${each.toFixed(2)} ms a guess`)
  assert.ok(each < 10)
})
