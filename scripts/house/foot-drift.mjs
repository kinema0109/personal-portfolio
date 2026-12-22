/**
 * Prints how far the planted shoe drifts over the floor while he walks. Reads the shoe from the atlas pixels and
 * places it with the page's own rules, step by step as a 60 Hz screen would draw it. Fails above 1 unit.
 * Then every unit of the stairs, up and down: how far the shoe he stands on is off its tread. Fails above 2 units.
 * Run: node scripts/house/foot-drift.mjs
 */
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { FLOOR, rise, STAIRS, stairY, STOREY } from '../../src/house/layout.ts'
import { climbPose, lean, newWorld, runPose, step, STRETCH, STRIDE, walkPose, walkTo } from '../../src/house/world.ts'

const art = new URL('../../src/house/art/', import.meta.url)
const sprites = JSON.parse(readFileSync(new URL('tho.json', art), 'utf8'))
/** An 8-bit RGBA PNG as { w, solid(x, y) }. */
function read(name) {
  const png = readFileSync(new URL(name, art)), idat = []
  let W, H
  for (let p = 8; p < png.length;) {
    const n = png.readUInt32BE(p), type = png.toString('latin1', p + 4, p + 8), d = png.subarray(p + 8, p + 8 + n)
    if (type === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6) throw Error(`expected an 8-bit RGBA ${name}`) }
    if (type === 'IDAT') idat.push(d)
    p += n + 12
  }
  const bpp = 4, raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(W * H * bpp), line = W * bpp
  for (let y = 0; y < H; y++) for (let i = 0; i < line; i++) {
    const f = raw[y * (line + 1)], a = i >= bpp ? px[y * line + i - bpp] : 0, b = y ? px[(y - 1) * line + i] : 0, c = y && i >= bpp ? px[(y - 1) * line + i - bpp] : 0
    const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c)
    px[y * line + i] = raw[y * (line + 1) + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]
  }
  return (x, y) => px[y * line + x * bpp + 3] > 0
}
const walk = read('tho.png'), climb = read('climb.png')

/** Left and right end of the sole on `row` of a walk frame, or null when that foot is in the air. */
function sole(frame, row, from, to) {
  const [ax, ay, w] = sprites[`walk${frame}`]
  let l = null, r = null
  for (let x = Math.max(0, from); x < Math.min(w, to); x++) if (walk(ax + x, ay + row)) { l ??= x; r = x }
  return l === null ? null : [l, r]
}
let worst = 0
// Both shoes stand on row 72; each is down for frames 0-4 of its own half of the cycle.
for (const [side, row, first] of [['near', 72, 0], ['far', 72, 4]]) {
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
// At a run one shoe is down for three frames of nine units, then none for one.
{
  const w = newWorld(), solid = (frame) => { const [ax, ay, cw] = sprites[`run${frame}`]; let l = null, r = null; for (let x = 0; x < cw; x++) if (walk(ax + x, ay + 72)) { l ??= x; r = x } return l === null ? null : [l, r] }
  let print = null, last = null, seen = 0
  w.x = 400
  walkTo(w, 1500, 'ground')
  while (w.mode !== 'run' || w.walked < 16 * STRETCH) {
    step(w, 1000 / 60, 0)
    const { frame, past } = runPose(w.walked), s = solid(frame)
    if (frame % 4 === 3) { if (s) throw Error(`run${frame} touches the floor`); print = null; continue }
    const at = s.map((x) => Math.round(w.x) + x + lean(72, past))
    // Flat for two frames, then on its toe.
    if (print && frame % 4 === last) worst = Math.max(worst, Math.max(Math.abs(at[0] - print[0]), Math.abs(at[1] - print[1])))
    else if (print && frame % 4 === 1) worst = Math.max(worst, Math.abs(at[0] - print[0]))
    else if (print) worst = Math.max(worst, Math.abs(at[1] - print[1]))
    if (!print || frame % 4 !== last) print = at
    last = frame % 4; seen++
  }
  console.log(`run: ${seen} screen frames with a shoe down, worst of walk and run ${worst} unit(s)`)
}
if (worst > 1) process.exitCode = 1

/** The top of the flight under world column `x`. */
const tread = (x) => STOREY + FLOOR - rise(Math.floor((STAIRS.start - x + 4) / STAIRS.tread))
for (const face of [-1, 1]) {
  let off = 0, seen = 0
  for (let x = STAIRS.top; x <= STAIRS.foot; x++) {
    // On a whole tread he may also be standing still, in a frame of its own.
    for (const n of [climbPose(x, face), (STAIRS.start - x) % STAIRS.tread ? null : climbPose(x, face, true)]) {
    if (n === null) continue
    seen++
    const y = Math.round(stairY(x)) - 73, ax = (n % 18) * 52, ay = Math.floor(n / 18) * 88
    // The lowest pixel of every column against the tread below it; his shoe stands where five columns agree.
    const gaps = []
    for (let c = 0; c < 52; c++) for (let r = 87; r >= 60; r--) if (climb(ax + c, ay + r)) { gaps.push(Math.abs(y + r + 1 - tread(x + face * (c - 24)))); break }
    off = Math.max(off, gaps.sort((a, b) => a - b)[4])
    }
  }
  console.log(`stairs ${face < 0 ? 'up' : 'down'}: ${seen} places, the shoe he stands on is at most ${off} unit(s) off its tread`)
  if (!(off <= 2)) process.exitCode = 1
}
