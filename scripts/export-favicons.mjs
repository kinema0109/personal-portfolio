/**
 * Renders the favicon set from public/favicon.svg (an 8x8 pixel-art monitor).
 *
 * Google Search shows a site's favicon next to its results only when the icon has its own
 * crawlable URL and is a square whose side is a multiple of 48px, so the SVG alone is not enough.
 * The icon is drawn on a whole-number pixel grid, so every size here is a nearest-neighbour
 * upscale with no smoothing. Sizes that are not a multiple of 8 (180) keep a whole-number scale
 * and pad the edge with the background colour.
 *
 * No dependencies: it reads the <rect> elements of the SVG and writes PNG and ICO by hand.
 *
 *   node scripts/export-favicons.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const SVG = 'public/favicon.svg'
const svg = readFileSync(SVG, 'utf8')

const viewBox = svg.match(/viewBox="0 0 (\d+) (\d+)"/)
if (!viewBox || viewBox[1] !== viewBox[2]) throw new Error(`${SVG}: expected a square viewBox`)
const GRID = Number(viewBox[1])

/** The SVG's pixel grid as RGB triples, painted in document order. */
const grid = Array.from({ length: GRID * GRID }, () => null)
for (const [, attrs] of svg.matchAll(/<rect([^>]*)\/>/g)) {
  const attr = (name, fallback) => {
    const m = attrs.match(new RegExp(`\\b${name}="([^"]+)"`))
    return m ? m[1] : fallback
  }
  const x = Number(attr('x', 0))
  const y = Number(attr('y', 0))
  const w = Number(attr('width'))
  const h = Number(attr('height'))
  const fill = attr('fill')
  if (!/^#[0-9a-f]{6}$/i.test(fill)) throw new Error(`${SVG}: unsupported fill ${fill}`)
  const rgb = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16))
  for (let row = y; row < y + h; row++) for (let col = x; col < x + w; col++) grid[row * GRID + col] = rgb
}
if (grid.some((px) => px === null)) throw new Error(`${SVG}: the first rect must cover the whole grid`)
const background = grid[0]

/** RGBA pixels of the icon at `size`, centred, at the largest whole-number scale that fits. */
function render(size) {
  const scale = Math.floor(size / GRID)
  const offset = Math.floor((size - scale * GRID) / 2)
  const out = Buffer.alloc(size * size * 4)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const gx = Math.floor((px - offset) / scale)
      const gy = Math.floor((py - offset) / scale)
      const inside = px >= offset && py >= offset && gx < GRID && gy < GRID
      const [r, g, b] = inside ? grid[gy * GRID + gx] : background
      out.set([r, g, b, 255], (py * size + px) * 4)
    }
  }
  return out
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(buf) {
  let c = 0xffffffff
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function png(size) {
  const rgba = render(size)
  const raw = Buffer.alloc(size * (size * 4 + 1))
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr.set([8, 6, 0, 0, 0], 8) // 8-bit RGBA, no interlace
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/** An ICO holding PNG images (supported by every browser that still asks for /favicon.ico). */
function ico(sizes) {
  const images = sizes.map(png)
  const header = Buffer.alloc(6)
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map((data, i) => {
    const e = Buffer.alloc(16)
    e.writeUInt8(sizes[i] % 256, 0)
    e.writeUInt8(sizes[i] % 256, 1)
    e.writeUInt16LE(1, 4) // colour planes
    e.writeUInt16LE(32, 6) // bits per pixel
    e.writeUInt32LE(data.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += data.length
    return e
  })
  return Buffer.concat([header, ...entries, ...images])
}

const OUTPUTS = [
  ['public/favicon-48x48.png', () => png(48)],
  ['public/favicon-96x96.png', () => png(96)],
  ['public/favicon-192x192.png', () => png(192)],
  ['public/favicon-512x512.png', () => png(512)],
  ['public/apple-touch-icon.png', () => png(180)],
  ['public/favicon.ico', () => ico([16, 32, 48])],
]
for (const [file, make] of OUTPUTS) {
  writeFileSync(file, make())
  console.log(`wrote ${file}`)
}
