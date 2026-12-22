import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { CORNER, fit, ink, onSheet, SHEET, UPRIGHT, upTo } from '../src/house/seer/sheet.ts'

test('a unit is a whole number of device pixels and the picture fits', () => {
  for (const [w, h, dpr] of [[1440, 900, 1], [1440, 900, 2], [768, 1024, 1], [768, 1024, 2], [390, 844, 3], [390, 664, 3], [360, 740, 2.625], [320, 568, 2], [844, 390, 3], [1920, 1080, 1.25]]) {
    const { upright, unit } = fit(w, h, dpr), box = upright ? UPRIGHT : CORNER
    assert.ok(Math.abs(unit * dpr - Math.round(unit * dpr)) < 1e-9)
    assert.ok(box.w * unit <= w - 28 && box.h * unit <= h - (h < 500 ? 52 : 88), `${w} x ${h}`)
  }
  // What a browser's own bars leave of a phone's screen: the sheet's width in CSS px.
  assert.deepEqual([[390, 664, 3], [375, 667, 2], [375, 548, 2], [360, 612, 3], [750, 340, 3]].map(([w, h, dpr]) => Math.round(fit(w, h, dpr).unit * SHEET.w)), [320, 336, 240, 288, 192])
})

test('ink has no gaps', () => {
  const dots: [number, number][] = []
  ink([3.2, 4.9], [40.6, 21.1], (x, y) => dots.push([x, y]))
  dots.forEach(([x, y], i) => i && assert.ok(Math.max(Math.abs(x - dots[i - 1][0]), Math.abs(y - dots[i - 1][1])) === 1))
  assert.deepEqual([dots[0], dots.at(-1)], [[2, 4], [40, 20]])
})

test('the sixty drawings lie on the sheet and grow to their end', () => {
  const all = JSON.parse(readFileSync(new URL('../src/house/seer/drawings.json', import.meta.url), 'utf8')) as Record<string, number[][][]>
  assert.equal(Object.values(all).flat().length, 60)
  for (const d of Object.values(all).flat()) {
    const s = onSheet(d)
    assert.ok(s.flat().every(([x, y]) => x >= 6 && x <= SHEET.w - 6 && y >= 6 && y <= SHEET.h - 6))
    assert.deepEqual(upTo(s, 1), s)
    let before = 0
    for (const f of [0, 0.25, 0.5, 0.75, 0.999]) { const n = upTo(s, f).flat().length; assert.ok(n >= before); before = n }
  }
})
