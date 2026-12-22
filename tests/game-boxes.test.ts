import assert from 'node:assert/strict'
import test from 'node:test'
import { beside, type Rect } from '../src/house/game/beside.ts'
import { IDS, spotOf } from '../src/house/game/places.ts'

const apart = (a: Rect, b: Rect) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y

test('the odds stand by their places, on the screen, clear of each other and of the machines', () => {
  for (const [w, h, scale] of [[1440, 900, 3], [768, 1024, 2], [390, 844, 7 / 3], [844, 390, 1.33]]) for (const row of [0, 264]) for (let from = -200; from < 1700; from += 37) {
    const area = { x: 8, y: 62, w: w - 16, h: h - 70 }, screen = { x: 0, y: 0, w, h }
    const at = IDS.map((id) => { const [x, y, bw, bh] = spotOf(id).box; return { x: (x - from) * scale, y: (y - row) * scale, w: bw * scale, h: bh * scale } })
    const taken = [{ x: 8, y: h - 200, w: 150, h: 60 }, { x: 200, y: h - 200, w: 170, h: 60 }]
    const boxes = beside(at, IDS.map(() => [112, 34]), taken, area)
    boxes.forEach((b, i) => {
      const seen = !apart(at[i], screen)
      if (!b) { assert.ok(!seen || w < 800 || h < 400 || at[i].x < 0 || at[i].x + at[i].w > w || at[i].y < 62, `${IDS[i]} has none at ${from}, ${w}`); return }
      assert.ok(seen, `${IDS[i]} is not on the screen`)
      assert.ok(b.x >= area.x && b.x + b.w <= area.x + area.w && b.y >= area.y && b.y + b.h <= area.y + area.h, `${IDS[i]} leaves the screen`)
      for (const o of [...taken, ...boxes.slice(i + 1)]) if (o) assert.ok(apart(b, o), `${IDS[i]} lies over another box at ${from}, ${w}`)
      // Near enough to say which place it means.
      assert.ok(Math.abs(b.y + b.h / 2 - at[i].y - at[i].h / 2) < at[i].h / 2 + 120)
    })
  }
})
