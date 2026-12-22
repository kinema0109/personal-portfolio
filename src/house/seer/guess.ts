// What the Seer sees and thinks: strokes in, words with their per cent out. No DOM, no library.
import { LAYERS, SCALES, TEMPERATURE, WEIGHTS, WORDS, type Word } from './net.ts'

export type Point = readonly [x: number, y: number]
export type Stroke = readonly Point[]
export interface Guess { word: Word; share: number }

type Numbers = Float32Array

/** His eyes: 28 x 28 cells, the drawing 22 cells long and in the middle. The same rule as scripts/house/seer/eyes.py. */
const N = 28, SIDE = 22, REACH = 1.5

/** The drawing as numbers from 0 to 1, row by row; null for an empty sheet. A cell is `clamp(1.5 - distance to the nearest line, 0, 1)`. */
export function look(strokes: readonly Stroke[]): Numbers | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const s of strokes) for (const [x, y] of s) {
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  if (!Number.isFinite(x1 - x0 + y1 - y0)) return null
  const long = Math.max(x1 - x0, y1 - y0)
  const k = long > 0 ? SIDE / long : 1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2
  const near = new Float64Array(N * N).fill(Infinity)
  for (const s of strokes) for (let i = 0; i < s.length; i++) {
    // A stroke of one point is a line of no length.
    if (i === 0 && s.length > 1) continue
    const a = s[Math.max(0, i - 1)], ax = (a[0] - mx) * k + N / 2, ay = (a[1] - my) * k + N / 2
    const dx = (s[i][0] - mx) * k + N / 2 - ax, dy = (s[i][1] - my) * k + N / 2 - ay, dd = dx * dx + dy * dy
    // Only cells the line can reach.
    const left = Math.max(0, Math.floor(Math.min(ax, ax + dx) - REACH - 0.5)), right = Math.min(N - 1, Math.ceil(Math.max(ax, ax + dx) + REACH - 0.5))
    const top = Math.max(0, Math.floor(Math.min(ay, ay + dy) - REACH - 0.5)), bottom = Math.min(N - 1, Math.ceil(Math.max(ay, ay + dy) + REACH - 0.5))
    for (let r = top; r <= bottom; r++) for (let c = left; c <= right; c++) {
      const px = c + 0.5 - ax, py = r + 0.5 - ay
      const t = dd > 0 ? Math.max(0, Math.min(1, (px * dx + py * dy) / dd)) : 0
      const q = (px - t * dx) ** 2 + (py - t * dy) ** 2
      if (q < near[r * N + c]) near[r * N + c] = q
    }
  }
  return Float32Array.from(near, (q) => Math.max(0, Math.min(1, REACH - Math.sqrt(q))))
}

/** The 8-bit weights, each filter with a scale of its own, as numbers; made once. */
let ready: Numbers[] | null = null
function* unpack(): Generator<void, Numbers[]> {
  if (ready) return ready
  const bytes = (text: string) => { const t = atob(text), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return b.buffer }
  const whole = new Int8Array(bytes(WEIGHTS))
  yield
  const scales = new Float32Array(bytes(SCALES)), all: Numbers[] = []
  let at = 0, s = 0
  // A layer's filters one after another, then its biases; SCALES holds one scale a filter and then the biases as they are.
  for (const { inputs, out, size } of LAYERS) {
    const n = inputs * size * size, w = new Float32Array(out * n)
    for (let o = 0; o < out; o++) { for (let i = 0; i < n; i++) w[o * n + i] = whole[at + o * n + i] * scales[s + o]; yield }
    all.push(w, scales.slice(s + out, s + 2 * out))
    at += out * n; s += 2 * out
  }
  return (ready = all)
}

/** The network's own numbers for each word, before they become per cent. It stops after every small piece of work, so that the page can draw in between. */
function* think(seen: Numbers): Generator<void, Numbers> {
  const all = yield* unpack()
  let x = seen, side = N, channels = 1
  for (const [l, { out, size, inputs, half, last }] of LAYERS.entries()) {
    const w = all[2 * l], bias = all[2 * l + 1]
    if (half) { x = halve(x, side, channels); side >>= 1 }
    if (last) { x = sum(x, side * side, channels); side = 1 }
    const area = side * side, y = new Float32Array(out * area)
    if (size === 1) for (let j = 0; j < area; j++) { mix(x, y, j, area, inputs, out, w, bias); yield }
    else for (let o = 0; o < out; o++) { slide(x, y, o, side, inputs === 1 && channels > 1, inputs, w, bias); yield }
    if (!last) for (let i = 0; i < y.length; i++) if (y[i] < 0) y[i] = 0
    x = y; channels = out
  }
  return x
}

/** The mean and the greatest value of every channel. */
function sum(x: Numbers, area: number, channels: number) {
  const y = new Float32Array(2 * channels)
  for (let c = 0; c < channels; c++) {
    let total = 0, most = 0
    for (let i = c * area; i < (c + 1) * area; i++) { total += x[i]; if (x[i] > most) most = x[i] }
    y[c] = total / area; y[channels + c] = most
  }
  return y
}

const at = new Int32Array(1024), value = new Float32Array(1024)
/** One cell, where every new channel is a sum of all the old ones. Most of the old ones are 0 there and cost nothing; four new ones at a time. */
function mix(x: Numbers, y: Numbers, j: number, area: number, inputs: number, out: number, w: Numbers, bias: Numbers) {
  let n = 0
  for (let i = 0; i < inputs; i++) { const v = x[i * area + j]; if (v !== 0) { at[n] = i; value[n++] = v } }
  // `out` is a multiple of four in every layer.
  for (let o = 0; o < out; o += 4) {
    const p = o * inputs, q = p + inputs, r = q + inputs, s = r + inputs
    let a = bias[o], b = bias[o + 1], c = bias[o + 2], d = bias[o + 3]
    for (let k = 0; k < n; k++) { const i = at[k], v = value[k]; a += w[p + i] * v; b += w[q + i] * v; c += w[r + i] * v; d += w[s + i] * v }
    y[o * area + j] = a; y[(o + 1) * area + j] = b; y[(o + 2) * area + j] = c; y[(o + 3) * area + j] = d
  }
}

const room = new Float32Array((N + 2) ** 2)
/** One new channel by filters of 3 x 3, nothing beyond the edge; `apart`: it reads only the channel of its own number. */
function slide(x: Numbers, y: Numbers, o: number, side: number, apart: boolean, inputs: number, w: Numbers, bias: Numbers) {
  const area = side * side, wide = side + 2, to = o * area
  room.fill(0)
  for (let j = 0; j < area; j++) y[to + j] = bias[o]
  for (let i = 0; i < inputs; i++) {
    const from = (apart ? o : i) * area, k = (o * inputs + i) * 9
    for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) room[(r + 1) * wide + c + 1] = x[from + r * side + c]
    const a = w[k], b = w[k + 1], c = w[k + 2], d = w[k + 3], e = w[k + 4], f = w[k + 5], g = w[k + 6], h = w[k + 7], n = w[k + 8]
    for (let r = 0; r < side; r++) {
      const p = r * wide, q = p + wide, s = q + wide, t = to + r * side
      for (let j = 0; j < side; j++) {
        y[t + j] += a * room[p + j] + b * room[p + j + 1] + c * room[p + j + 2] + d * room[q + j] + e * room[q + j + 1] + f * room[q + j + 2] + g * room[s + j] + h * room[s + j + 1] + n * room[s + j + 2]
      }
    }
  }
}

function halve(x: Numbers, side: number, channels: number) {
  const h = side >> 1, y = new Float32Array(channels * h * h)
  for (let c = 0; c < channels; c++) for (let r = 0; r < h; r++) for (let i = 0; i < h; i++) {
    const p = c * side * side + 2 * r * side + 2 * i
    y[c * h * h + r * h + i] = Math.max(x[p], x[p + 1], x[p + side], x[p + side + 1])
  }
  return y
}

/** All twenty words, the likeliest first; their shares add up to 1. Nothing for an empty sheet. In small pieces: call `next` until it is done. */
export function* guessing(strokes: readonly Stroke[]): Generator<void, Guess[]> {
  const seen = look(strokes)
  if (!seen) return []
  const z = yield* think(seen), top = Math.max(...z), e = Array.from(z, (v) => Math.exp((v - top) / TEMPERATURE)), all = e.reduce((a, b) => a + b)
  return WORDS.map((word, i) => ({ word, share: e[i] / all })).sort((a, b) => b.share - a.share)
}
/** The same in one go. */
export function guess(strokes: readonly Stroke[]): Guess[] {
  const work = guessing(strokes)
  for (;;) { const step = work.next(); if (step.done) return step.value }
}
