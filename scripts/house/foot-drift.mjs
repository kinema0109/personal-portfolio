/**
 * Prints how far the planted shoe drifts over the floor while he walks. Reads the shoe from the atlas pixels and
 * places it with the page's own rules, step by step as a 60 Hz screen would draw it. Fails above 1 unit.
 * Run: node scripts/house/foot-drift.mjs
 */
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { lean, newWorld, step, STRIDE, walkPose } from '../../src/house/world.ts'

const art = new URL('../../src/house/art/', import.meta.url)
const png = readFileSync(new URL('house-atlas.png', art))
const { sprites } = JSON.parse(readFileSync(new URL('house-atlas.json', art), 'utf8'))
let W, H, bpp, trns, idat = []
for (let p = 8; p < png.length;) {
  const n = png.readUInt32BE(p), type = png.toString('latin1', p + 4, p + 8), d = png.subarray(p + 8, p + 8 + n)
  if (type === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6) throw Error('expected an 8-bit RGBA atlas'); bpp = 4 }
  if (type === 'IDAT') idat.push(d)
  p += n + 12
}
const raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(W * H * bpp), line = W * bpp
for (let y = 0; y < H; y++) for (let i = 0; i < line; i++) {
  const f = raw[y * (line + 1)], a = i >= bpp ? px[y * line + i - bpp] : 0, b = y ? px[(y - 1) * line + i] : 0, c = y && i >= bpp ? px[(y - 1) * line + i - bpp] : 0
  const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c)
  px[y * line + i] = raw[y * (line + 1) + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]
}

/** Left and right end of the sole on `row` of a walk frame, or null when that foot is in the air. */
function sole(frame, row, from, to) {
  const [ax, ay, w] = sprites[`walk${frame}`]
  let l = null, r = null
  for (let x = Math.max(0, from); x < Math.min(w, to); x++) if (px[(ay + row) * line + (ax + x) * bpp + 3]) { l ??= x; r = x }
  return l === null ? null : [l, r]
}
let worst = 0
// The near shoe stands on row 72, the far one a row higher; each is down for frames 0-4 of its own half of the cycle.
for (const [side, row, first] of [['near', 72, 0], ['far', 71, 4]]) {
  let print = null, drift = 0
  const seen = [], w = newWorld()
  w.x = 40.3
  while (w.walked < (first + 5) * STRIDE) {
    step(w, 1000 / 60, 1)
    if (w.walked < first * STRIDE || w.walked >= (first + 5) * STRIDE) continue
    const { frame, past } = walkPose(w.walked), k = frame - first < 0 ? frame + 8 - first : frame - first
    // Only this foot: it is on the floor ahead of him at first and behind him at last.
    const mid = 20 + (side === 'far' ? 3 : 0) + 10 - 5 * k
    const s = sole(frame, row, mid - 3, mid + 11)
    if (!s) throw Error(`${side} shoe is not on the floor in walk${frame}`)
    const at = s.map((x) => Math.round(w.x) + x + lean(row, past))
    if (k === 1) print ??= at
    seen.push([k, at])
  }
  for (const [k, [l, r]] of seen) {
    // Heel down: the heel is the fixed point. Heel lifted: the toe is. Flat: both.
    const d = k === 0 ? Math.abs(l - print[0]) : k === 4 ? Math.abs(r - print[1]) : Math.max(Math.abs(l - print[0]), Math.abs(r - print[1]))
    drift = Math.max(drift, d)
  }
  console.log(`${side} foot: down for ${seen.length} screen frames, drifts ${drift} unit(s)`)
  worst = Math.max(worst, drift)
}
if (worst > 1) process.exit(1)
