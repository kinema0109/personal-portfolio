import climbUrl from './art/climb.png'
import colours from './art/colours.json'
import nightUrl from './art/night.png'
import roofUrl from './art/roof.png'
import stairsUrl from './art/stairs.png'
import railsUrl from './art/stairs-front.png'
import thoUrl from './art/tho.png'
import tho from './art/tho.json'
import { climbed, FLOOR, HEIGHT, place, PLACES, rise, STAIRS, STOREY, top, WORLD, type Place, type RoomId } from './layout.ts'
import { LOOKS } from './rooms/looks'
import { climbPose, cone, HIP, isOn, lean, lightOn, rowOf, treads, walkPose, type Lamp, type World } from './world.ts'

/**
 * Draws the house on a canvas of one pixel per scene unit; CSS enlarges it in whole device pixels, so nothing in it can
 * have another pixel size. How the art was made and what a room delivers: docs/PIXEL_HOUSE_TRIAL.md.
 */

/** Where a sprite lies in its atlas, and where its top left corner stands in the room. */
type Cells = Record<string, number[]>

/** One room's pictures, as scripts/house/export.py writes them. Everything counts from the room's own top left corner. */
export interface Look {
  /** Everything that does not move, with the lamp off. */
  piece: string
  /** What the lamp changes, drawn while thing `by` is on; and the lamp itself, for its light on Thọ. */
  light?: { src: string; by: string; lamp: Lamp }
  /** What moves. A sprite `name.lit` takes the place of `name` while the lamp is on. */
  sprites?: { src: string; at: Cells }
  /** The visible pixels of the data leads, as [step, x, y]: packets run along them. */
  leads?: readonly number[][]
  /** Places the sprites, every frame. */
  draw?(pen: Pen): void
}
export interface Pen {
  /** The house's clock in ms; it stands still at 0 with reduced motion. */
  t: number
  still: boolean
  /** The thing that is pointed at. */
  lit: string | null
  on(id: string): boolean
  /** Ms since a thing was last used. */
  since(id: string): number
  put(sprite: string, dx?: number, dy?: number): void
  /** The same, with a one-pixel rim round it while thing `id` is pointed at. */
  thing(id: string, sprite: string, dx?: number, dy?: number): void
}

type Picture = HTMLImageElement | HTMLCanvasElement
interface Loaded {
  piece: Picture; light?: Picture; atlas?: Picture; halo?: Picture
  /** The rows under his soles a step darker, with the lamp off and on. */
  shade: Picture[]
  /** The lit edges of his frames, see `edges`. */
  edges?: Picture
}
export interface Art { night: Picture; roof: Picture; stairs: Picture; steps: Picture; rails: Picture; tho: Picture; climb: Picture; rooms: Record<RoomId, Loaded> }

/** Column of his cell that stands on `world.x`, facing right; the height of a cell; and the cells of the climbing frames. */
const FOOT = 24
const SOLE = 73
const CELL = 52
const CLIMB = { h: 88, across: 18 }
const FRAMES = Object.keys(tho).length
/** Rows of the night picture above the house, and of the roof picture. */
const SKY = 420
const ROOF = 100
/** Packets on a lead: one every so many units, this long, this many units a second. */
const PACKET = { every: 44, length: 4, speed: 26 }

const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i }
function sheet(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  return [c, c.getContext('2d', { willReadFrequently: true })!] as const
}
/** An atlas as flat silhouettes: for the rim round what is pointed at. */
function flat(img: Picture, colour: string) {
  const [c, g] = sheet(img.width, img.height)
  g.drawImage(img, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = colour
  g.fillRect(0, 0, c.width, c.height)
  return c
}
/** The contact shadow's floor: one step darker, as `contact` in scripts/house/hand.py. */
function darker(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const [c, g] = sheet(w, h)
  paint(g)
  const d = g.getImageData(0, 0, w, h), p = d.data
  for (let i = 0; i < p.length; i += 4) { p[i] = Math.floor(p[i] * 0.78); p[i + 1] = Math.floor(p[i + 1] * 0.78); p[i + 2] = Math.floor(p[i + 2] * 0.82) }
  g.putImageData(d, 0, 0)
  return c
}

/**
 * The lamp's light on him, worked out once: for every frame and every few units between him and the bulb, the pixels of his
 * edge that face it, in the colours of light level 1 or 2 (tho.png holds him in both). The rule is `figure` in
 * scripts/house/hand.py. Distances count the way he faces, so the mirrored drawing is lit on the right side too.
 */
/** How deep the light reaches in from his outline, which is up to two pixels wide. */
const REACH = 5
const EVERY = 6
const spread = (lamp: Lamp) => Math.ceil(cone(lamp) / EVERY)
function edges(img: Picture, lamp: Lamp) {
  const w = FRAMES * CELL, n = spread(lamp)
  const [, from] = sheet(w, SOLE * 3)
  from.drawImage(img, 0, 0)
  const src = from.getImageData(0, 0, w, SOLE * 3).data
  const [c, g] = sheet(w, SOLE * (2 * n + 1))
  const out = g.createImageData(c.width, c.height)
  for (let step = -n; step <= n; step++) {
    const level = lightOn(lamp, step * EVERY)
    if (level === 0) continue
    for (let row = 0; row < SOLE; row++) {
      const vy = lamp.y - (FLOOR - SOLE) - row
      if (vy >= 0) continue
      for (let x = 0; x < w; x++) {
        if (src[(row * w + x) * 4 + 3] === 0) continue
        const cell = Math.floor(x / CELL) * CELL, vx = step * EVERY - (x - cell - FOOT)
        if (Math.abs(vx) >= lamp.open * -vy + 6) continue
        const far = Math.hypot(vx, vy) + 0.1
        for (let k = 1; k <= REACH; k++) {
          const u = x + Math.round((vx / far) * k), v = row + Math.round((vy / far) * k)
          if (v >= 0 && u >= cell && u < cell + CELL && src[(v * w + u) * 4 + 3] !== 0) continue
          const a = ((row + SOLE * level) * w + x) * 4, b = (((step + n) * SOLE + row) * w + x) * 4
          for (let i = 0; i < 4; i++) out.data[b + i] = src[a + i]
          break
        }
      }
    }
  }
  g.putImageData(out, 0, 0)
  return c
}

async function loadRoom(look: Look, man: Picture): Promise<Loaded> {
  const [piece, light, atlas] = await Promise.all([load(look.piece), look.light && load(look.light.src), look.sprites && load(look.sprites.src)])
  const shade = [false, true].map((on) => darker(piece.width, 3, (g) => {
    g.drawImage(piece, 0, 2 - FLOOR)
    if (on && light) g.drawImage(light, 0, 2 - FLOOR)
  }))
  return { piece, light, atlas, halo: atlas && flat(atlas, colours.glow), shade, edges: look.light && edges(man, look.light.lamp) }
}
export async function loadArt(): Promise<Art> {
  const [man, night, roof, stairs, rails, climb] = await Promise.all([thoUrl, nightUrl, roofUrl, stairsUrl, railsUrl, climbUrl].map(load))
  const rooms = await Promise.all(PLACES.map((p) => loadRoom(LOOKS[p.id], man)))
  return {
    night, roof, stairs, rails, tho: man, climb, steps: darker(stairs.width, stairs.height, (g) => g.drawImage(stairs, 0, 0)),
    rooms: Object.fromEntries(PLACES.map((p, i) => [p.id, rooms[i]])) as Record<RoomId, Loaded>,
  }
}

export interface View { x: number; y: number; w: number; h: number }
export interface Scene { world: World; lit: string | null; still: boolean; tap: { x: number; y: number; at: number } | null }

/** Rows of a room's picture: the ground floor's go on below the storey, with the stone base and the lawn. */
const rows = (p: Place) => (p.lane === 'upper' ? STOREY : HEIGHT - STOREY)
const lampOn = (w: World, p: Place) => { const l = LOOKS[p.id].light; return !!l && isOn(w, l.by) }
/** A room without what moves in it. */
function drawRoom(g: CanvasRenderingContext2D, art: Art, w: World, p: Place) {
  const { piece, light } = art.rooms[p.id]
  for (const img of lampOn(w, p) ? [piece, light!] : [piece]) g.drawImage(img, 0, 0, p.w, rows(p), p.x, top(p.lane), p.w, rows(p))
}

/** The floor right under his soles is a step darker, on every light. */
function drawContact(g: CanvasRenderingContext2D, art: Art, w: World, x: number) {
  if (w.lane !== 'stairs' || climbed(x) <= 0) {
    const lane = w.lane === 'upper' ? 'upper' : 'ground', left = x - (w.face === 1 ? 12 : 11)
    for (const p of PLACES) {
      if (p.lane !== lane) continue
      const img = art.rooms[p.id].shade[lampOn(w, p) ? 1 : 0]
      for (const [row, inset] of [[0, 3], [1, 0], [2, 3]]) {
        const a = Math.max(p.x, left + inset), b = Math.min(p.x + p.w, left + 24 - inset)
        if (b > a) g.drawImage(img, a - p.x, row, b - a, 1, a, top(lane) + FLOOR - 2 + row, b - a, 1)
      }
    }
    return
  }
  const { x: hall } = place('hall')
  const on = treads(x, w.face)
  // Resting on the way up, he has the other shoe on the next tread.
  if (w.mode === 'stand' && w.face === -1) on.push(on[0] + 1)
  for (const n of on) {
    const a = STAIRS.start - STAIRS.tread * n - 4, y = STOREY + FLOOR - rise(n)
    g.drawImage(art.steps, a - hall, y, STAIRS.tread, 2, a, y, STAIRS.tread, 2)
  }
}

function drawTho(g: CanvasRenderingContext2D, art: Art, w: World, still: boolean) {
  const x = Math.round(w.x)
  const y = Math.round(rowOf({ ...w, x }))
  const rung = w.lane === 'stairs' ? climbPose(x, w.face, w.mode === 'stand') : null
  drawContact(g, art, w, x)
  g.save()
  g.translate(x, y - SOLE)
  if (w.face === -1) { g.translate(1, 0); g.scale(-1, 1) }
  const idle = (w.now - w.since) % 3900
  const breath = !still && Math.floor(idle / 950) % 2 === 1
  if (rung !== null) {
    const ax = (rung % CLIMB.across) * CELL, ay = Math.floor(rung / CLIMB.across) * CLIMB.h
    g.drawImage(art.climb, ax, ay, CELL, CLIMB.h, -FOOT, 0, CELL, CLIMB.h)
    // Standing on a tread he breathes as on the floor: everything above the belt lifts by one.
    if (w.mode === 'stand' && breath) g.drawImage(art.climb, ax, ay, CELL, 38, -FOOT, -1, CELL, 38)
  } else {
    const { frame, past } = walkPose(w.walked)
    const walks = w.mode === 'walk'
    const name = walks ? `walk${frame}` : w.mode === 'use' ? 'reach' : still ? 'idle0' : idle > 3780 ? 'idle2' : breath ? 'idle1' : 'idle0'
    const [ax] = (tho as Cells)[name]
    const cell = (img: Picture, ay: number) => {
      if (!walks) { g.drawImage(img, ax, ay, CELL, SOLE, -FOOT, 0, CELL, SOLE); return }
      // One drawn frame lasts five units of floor. Leaning its legs by up to two keeps the planted shoe where it is.
      g.drawImage(img, ax, ay, CELL, HIP, -FOOT, 0, CELL, HIP)
      for (let row = HIP; row < SOLE; row++) g.drawImage(img, ax, ay + row, CELL, 1, lean(row, past) - FOOT, row, CELL, 1)
    }
    cell(art.tho, 0)
    // shortcut: on the stairs he takes no lamp light, to be added when the hall or the landing gets a lamp.
    for (const p of PLACES) {
      const { light } = LOOKS[p.id]
      if (!light || p.lane !== w.lane || !lampOn(w, p)) continue
      const away = (p.x + light.lamp.x - x) * w.face
      if (lightOn(light.lamp, away) > 0) cell(art.rooms[p.id].edges!, (Math.round(away / EVERY) + spread(light.lamp)) * SOLE)
    }
  }
  g.restore()
}

export function draw(g: CanvasRenderingContext2D, art: Art, v: View, s: Scene) {
  const { world: w, still } = s
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.imageSmoothingEnabled = false
  // Beyond the picture the sky and the lawn simply go on.
  g.fillStyle = colours.sky; g.fillRect(0, 0, v.w, v.h)
  g.translate(-v.x, -v.y)
  const { night } = art
  g.fillStyle = colours.grass; g.fillRect(v.x, night.height - SKY, v.w, 9999)
  if (v.x < WORLD.from) g.drawImage(night, 0, 0, 1, night.height, v.x, -SKY, WORLD.from - v.x, night.height)
  if (v.x + v.w > WORLD.to) g.drawImage(night, night.width - 1, 0, 1, night.height, WORLD.to, -SKY, v.x + v.w - WORLD.to, night.height)
  g.drawImage(night, 0, -SKY)

  const t = still ? 0 : w.now
  for (const p of PLACES) {
    const y0 = top(p.lane)
    if (p.x > v.x + v.w || p.x + p.w < v.x || y0 > v.y + v.h || y0 + rows(p) < v.y) continue
    drawRoom(g, art, w, p)
    const look = LOOKS[p.id], room = art.rooms[p.id], on = lampOn(w, p)
    if (!look.draw && !look.leads) continue
    g.save()
    g.beginPath(); g.rect(p.x, y0, p.w, rows(p)); g.clip()
    g.translate(p.x, y0)
    const run = Math.floor((t * PACKET.speed) / 1000)
    for (const [step, x, y] of look.leads ?? []) {
      const at = (step + run) % PACKET.every
      if (at < PACKET.length) { g.fillStyle = at === 0 ? colours.data2 : colours.data; g.fillRect(x, y, 1, 1) }
    }
    const put = (src: Picture, n: string, dx: number, dy: number) => {
      const { at } = look.sprites!
      const [ax, ay, sw, sh, x, y] = (on && at[`${n}.lit`]) || at[n]
      g.drawImage(src, ax, ay, sw, sh, x + dx, y + dy, sw, sh)
    }
    look.draw?.({
      t, still, lit: s.lit, on: (id) => isOn(w, id), since: (id) => w.now - (w.reacted[id] ?? -1e9),
      put: (n, dx = 0, dy = 0) => put(room.atlas!, n, dx, dy),
      thing: (id, n, dx = 0, dy = 0) => {
        if (id === s.lit) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(room.halo!, n, dx + ox, dy + oy)
        put(room.atlas!, n, dx, dy)
      },
    })
    g.restore()
  }
  const hall = place('hall')
  g.drawImage(art.stairs, hall.x, 0)
  g.drawImage(art.rails, hall.x, 0)
  g.drawImage(art.roof, 0, -ROOF)

  if (s.tap && w.now - s.tap.at < 450) {
    const k = Math.floor((w.now - s.tap.at) / 150)
    g.fillStyle = colours.glow
    for (const d of [-1, 1]) g.fillRect(s.tap.x + d * (3 + k * 2) - 1, s.tap.y, 3, 1)
  }

  drawTho(g, art, w, still)
  // On the stairs and upstairs he is behind the rails; in the hall he walks past in front of them.
  if (w.lane !== 'ground') g.drawImage(art.rails, hall.x, 0)
}
