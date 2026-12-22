import climbUrl from './art/climb.png'
import colours from './art/colours.json'
import nightUrl from './art/night.png'
import roofUrl from './art/roof.png'
import stairsUrl from './art/stairs.png'
import railsUrl from './art/stairs-front.png'
import thoUrl from './art/tho.png'
import tho from './art/tho.json'
import { climbed, FLOOR, HEIGHT, place, PLACES, rise, STAIRS, STOREY, top, WORLD, type Place, type RoomId } from './layout.ts'
import { SPARKLE } from './game/places.ts'
import type { Drawer } from './robot.ts'
import { LOOKS } from './rooms/looks'
import { climbPose, frameOf, HIP, isOn, lean, lightOn, moving, rowOf, runPose, treads, walkPose, type Lamp, type World } from './world.ts'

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
  /** The pixels of the data leads, as [step, x, y] and a 1 for those that something hides: packets run along the others, and in the X-ray along all. */
  leads?: readonly number[][]
  /** Places the sprites, every frame. */
  draw?(pen: Pen): void
  /** What flies in front of him, over the edge of the room too. */
  over?(pen: Pen): void
  /** The X-ray: what is running, drawn in its own colours on top of the finished blueprint. The leads come by themselves. */
  running?(pen: Pen): void
}
export interface Pen {
  /** The house's clock in ms; it stands still at 0 with reduced motion. */
  t: number
  still: boolean
  /** The thing that is pointed at. */
  lit: string | null
  on(id: string): boolean
  /** The house's clock, also with reduced motion. */
  now: number
  /** The blueprint is being drawn: leave out what `running` draws whole. */
  blue: boolean
  /** The cabinet and the robot that fetches from it. */
  drawer: Drawer
  /** Ms since a thing was last used, Infinity if it never was; `answer` is the same for movements, so never with reduced motion. */
  since(id: string): number
  answer(id: string): number
  /** Whether a sprite is in its place; the small game takes some away. */
  home(sprite: string): boolean
  /** The middle of his chest, counted from this room's corner; and a warm flash over him, as strong as `alpha`. */
  man: { x: number; y: number }
  warm(alpha: number): void
  put(sprite: string, dx?: number, dy?: number): void
  /** Adds the sprite's colours to what is there already: light. */
  add(sprite: string, dx?: number, dy?: number): void
  /** Only the rim of a sprite, while thing `id` is pointed at: for things of several sprites. */
  rim(id: string, sprite: string, dx?: number, dy?: number): void
  /** The same, with a one-pixel rim round it while thing `id` is pointed at. */
  thing(id: string, sprite: string, dx?: number, dy?: number): void
}

/** What the small game adds to the picture, see game/draw.ts. */
export interface Extras {
  /** Whether a room's sprite stands in its place, so that the room draws it. */
  home(sprite: string): boolean
  /** A second Thọ. */
  twin: World | null
  /** Something of it is on the stairs or upstairs, behind the rails. */
  up: boolean
  /** Draws these layers; `up`: only what is behind the rails, or only what is not. `dark`: the rooms without their lamp. */
  draw(g: CanvasRenderingContext2D, layers: readonly string[], up: boolean | null, how: { blue: boolean; lit: string | null; dark: readonly { x: number; y: number; w: number; h: number }[] }): void
}

export type Picture = HTMLImageElement | HTMLCanvasElement
interface Loaded {
  piece: Picture; light?: Picture; atlas?: Picture; halo?: Picture
  /** The rows under his soles a step darker, with the lamp off and on. */
  shade: Picture[]
  /** The data leads, hidden parts too, as the X-ray shows them. */
  leads?: Picture
}
/** Everything the house is drawn with. A room whose pictures did not load is missing. */
interface Set { night: Picture; roof: Picture; stairs: Picture; steps: Picture; rails: Picture; tho: Picture; climb: Picture; /** Both of him as flat silhouettes. */ flash: { tho: Picture; climb: Picture }; rooms: Partial<Record<RoomId, Loaded>>; sky: string; grass: string }
/** The house, and the same as a blueprint. */
export interface Art { plain: Set; blue: Set; loaded: number }

/** Column of his cell that stands on `world.x`, facing right; the height of a cell; and the cells of the climbing frames. */
const FOOT = 24
const SOLE = 73
const CELL = 52
const CLIMB = { h: 88, across: 18, down: 7 }
/** tho.png and climb.png hold him four times, see scripts/house/tho.py: 1 and 2 in the light levels, 3 for a room without its lamp. */
const DARK = 3
/** Rows from his soles up to his chest. */
const CHEST = 40
/** Rows of the night picture above the house, and of the roof picture. */
const SKY = 420
const ROOF = 100
/** Packets on a lead: one every so many units, this long, this many units a second. */
const PACKET = { every: 44, length: 4, speed: 26 }

export const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i }
function sheet(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  return [c, c.getContext('2d', { willReadFrequently: true })!] as const
}
/** An atlas as flat silhouettes: for the rim round what is pointed at. */
export function flat(img: Picture, colour: string) {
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

/** `xray` in scripts/house/hand.py: ten blues by brightness. Every picture is opaque where it is not empty, so recolouring the pictures once is recolouring the house. */
const BLUES = colours.xblue.map((h) => parseInt(h.slice(1), 16))
const blueOf = (r: number, g: number, b: number) => { const l = r * 0.299 + g * 0.587 + b * 0.114; let n = 0; while (n < colours.xsteps.length && l > colours.xsteps[n]) n++; return BLUES[n] }
const blueHex = (h: string) => { const v = parseInt(h.slice(1), 16); return `#${blueOf(v >> 16, (v >> 8) & 255, v & 255).toString(16).padStart(6, '0')}` }
export function blueprint(img: Picture) {
  const [c, g] = sheet(img.width, img.height)
  g.drawImage(img, 0, 0)
  // Whole pixels at once, and every colour worked out only the first time: the pictures have few colours and millions of pixels.
  const d = g.getImageData(0, 0, c.width, c.height), p = new Uint32Array(d.data.buffer), known = new Map<number, number>()
  for (let i = 0; i < p.length; i++) {
    const v = p[i]
    if (v === 0) continue
    let to = known.get(v)
    if (to === undefined) {
      const b = blueOf(v & 255, (v >> 8) & 255, (v >> 16) & 255)
      known.set(v, to = ((v & 0xff000000) | ((b & 255) << 16) | (b & 0xff00) | (b >> 16)) >>> 0)
    }
    p[i] = to
  }
  g.putImageData(d, 0, 0)
  return c
}

/**
 * The lamp's light on him: the pixels of his edge that face the bulb, in the colours of light level 1 or 2 (his pictures hold him in both).
 * The rule is `figure` in scripts/house/hand.py. Distances count the way he faces, so the mirrored drawing is lit on the right side too.
 */
/** How deep the light reaches in from his outline, which is up to two pixels wide. */
const REACH = 5
/** On a floor the edge changes with every so many units, so that it does not flicker as he walks. */
const EVERY = 6
const [, cell] = sheet(CELL, CLIMB.h * 2)
/** Worked out when he has another frame or place; the last two are kept, for each of the pictures: sometimes there are two of him. */
const edges = new WeakMap<Picture, { key: string; sheet: HTMLCanvasElement }[]>()
/** `him`: his frame; the bulb is `dx` units ahead of him and `dy` rows below his cell's top. */
function edge({ img, ax, ay, h, copy }: { img: Picture; ax: number; ay: number; h: number; copy: number }, level: 1 | 2, open: number, dx: number, dy: number) {
  const key = [ax, ay, level, open, dx, dy].join(), kept = edges.get(img) ?? [], same = kept.find((k) => k.key === key)
  if (same) return same.sheet
  // The frame as he is, and below it in this light.
  cell.clearRect(0, 0, CELL, h * 2)
  for (const n of [0, 1]) cell.drawImage(img, ax, ay + copy * level * n, CELL, h, 0, h * n, CELL, h)
  const px = new Uint32Array(cell.getImageData(0, 0, CELL, h * 2).data.buffer), out = cell.createImageData(CELL, CLIMB.h), to = new Uint32Array(out.data.buffer)
  for (let row = Math.max(0, Math.floor(dy) + 1); row < h; row++) for (let x = 0; x < CELL; x++) {
    const at = row * CELL + x
    if (px[at] === 0) continue
    const vx = dx - (x - FOOT), vy = dy - row
    if (Math.abs(vx) >= open * -vy + 6) continue
    const far = Math.hypot(vx, vy) + 0.1
    for (let k = 1; k <= REACH; k++) {
      const u = x + Math.round((vx / far) * k), v = row + Math.round((vy / far) * k)
      if (v >= 0 && u >= 0 && u < CELL && px[v * CELL + u] !== 0) continue
      to[at] = px[at + h * CELL]
      break
    }
  }
  const c = kept.length > 1 ? kept.shift()!.sheet : sheet(CELL, CLIMB.h)[0]
  c.getContext('2d')!.putImageData(out, 0, 0)
  edges.set(img, [...kept, { key, sheet: c }])
  return c
}

async function loadRoom(look: Look): Promise<Loaded> {
  const [piece, light, atlas] = await Promise.all([load(look.piece), look.light && load(look.light.src), look.sprites && load(look.sprites.src)])
  const shade = [false, true].map((on) => darker(piece.width, 3, (g) => {
    g.drawImage(piece, 0, 2 - FLOOR)
    if (on && light) g.drawImage(light, 0, 2 - FLOOR)
  }))
  return { piece, light, atlas, halo: atlas && flat(atlas, colours.glow), shade }
}
function drawLeads(p: Place) {
  const [c, g] = sheet(p.w, rows(p))
  g.fillStyle = colours.lead
  for (const [, x, y] of LOOKS[p.id].leads ?? []) g.fillRect(x, y, 1, 1)
  return c
}
const blueRoom = ({ piece, light, atlas, halo, shade }: Loaded, p: Place): Loaded => ({
  piece: blueprint(piece), light: light && blueprint(light), atlas: atlas && blueprint(atlas), halo, shade: shade.map(blueprint),
  leads: LOOKS[p.id].leads && drawLeads(p),
})
export async function loadArt(): Promise<Art> {
  const [man, night, roof, stairs, rails, climb] = await Promise.all([thoUrl, nightUrl, roofUrl, stairsUrl, railsUrl, climbUrl].map(load))
  const tries = await Promise.allSettled(PLACES.map((p) => loadRoom(LOOKS[p.id])))
  const rooms: Set['rooms'] = {}, blue: Set['rooms'] = {}
  tries.forEach((r, i) => {
    if (r.status === 'rejected') { console.error(`The ${PLACES[i].name} did not load`, r.reason); return }
    rooms[PLACES[i].id] = r.value
    blue[PLACES[i].id] = blueRoom(r.value, PLACES[i])
  })
  const steps = darker(stairs.width, stairs.height, (g) => g.drawImage(stairs, 0, 0))
  const flash = (colour: string) => ({ tho: flat(man, colour), climb: flat(climb, colour) })
  return {
    plain: { night, roof, stairs, steps, rails, tho: man, climb, flash: flash(colours.glow), rooms, sky: colours.sky, grass: colours.grass },
    blue: {
      night: blueprint(night), roof: blueprint(roof), stairs: blueprint(stairs), steps: blueprint(steps), rails: blueprint(rails), tho: blueprint(man), climb: blueprint(climb), flash: flash(blueHex(colours.glow)),
      rooms: blue, sky: blueHex(colours.sky), grass: blueHex(colours.grass),
    },
    loaded: Object.keys(rooms).length,
  }
}

/** The part of the world that is shown, in units, and how many canvas pixels a unit gets. */
export interface View { x: number; y: number; w: number; h: number; k: number }
export interface Scene { world: World; drawer: Drawer; lit: string | null; still: boolean; tap: { x: number; y: number; at: number } | null; game: Extras | null }

/** Rows of a room's picture: the ground floor's go on below the storey, with the stone base and the lawn. */
const rows = (p: Place) => (p.lane === 'upper' ? STOREY : HEIGHT - STOREY)
const lampOn = (w: World, p: Place) => { const l = LOOKS[p.id].light; return !!l && isOn(w, l.by) }
/** A room without what moves in it, in its own corner. */
function drawRoom(g: CanvasRenderingContext2D, { piece, light }: Loaded, w: World, p: Place) {
  for (const img of lampOn(w, p) ? [piece, light!] : [piece]) g.drawImage(img, 0, 0, p.w, rows(p), 0, 0, p.w, rows(p))
}

/** The floor right under his soles is a step darker, on every light. */
function drawContact(g: CanvasRenderingContext2D, art: Set, w: World, x: number) {
  if (w.lane !== 'stairs' || climbed(x) <= 0) {
    const lane = w.lane === 'upper' ? 'upper' : 'ground', left = x - (w.face === 1 ? 12 : 11)
    for (const p of PLACES) {
      if (p.lane !== lane) continue
      const img = art.rooms[p.id]?.shade[lampOn(w, p) ? 1 : 0]
      if (!img) continue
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
  if (!moving(w) && w.face === -1) on.push(on[0] + 1)
  for (const n of on) {
    const a = STAIRS.start - STAIRS.tread * n - 4, y = STOREY + FLOOR - rise(n)
    g.drawImage(art.steps, a - hall, y, STAIRS.tread, 2, a, y, STAIRS.tread, 2)
  }
}

/** Draws him, with a rim round him if he is pointed at, and returns how to lay a flat colour over him. */
function drawTho(g: CanvasRenderingContext2D, art: Set, w: World, still: boolean, rim = false) {
  const x = Math.round(w.x)
  const y = Math.round(rowOf({ ...w, x }))
  const rung = w.lane === 'stairs' ? climbPose(x, w.face, !moving(w)) : null
  drawContact(g, art, w, x)
  const idle = (w.now - w.since) % 3900
  const breath = !still && Math.floor(idle / 950) % 2 === 1
  /** Draws him from cells of the same order, at his place and the way he faces. */
  const paint = (img: Picture, ax: number, ay: number, h: number) => {
    const part = (from: number, rows: number, dx: number, dy: number) => g.drawImage(img, ax, ay + from, CELL, rows, dx - FOOT, dy, CELL, rows)
    g.save()
    g.translate(x, y - SOLE)
    if (w.face === -1) { g.translate(1, 0); g.scale(-1, 1) }
    if (rung === null && moving(w)) {
      // One drawn frame lasts five units of floor, nine at a run. Leaning its legs meanwhile keeps the planted shoe where it is.
      const { past } = (w.mode === 'run' ? runPose : walkPose)(w.walked)
      part(0, HIP, 0, 0)
      for (let row = HIP; row < SOLE; row++) part(row, 1, lean(row, past), row)
    } else {
      part(0, h, 0, 0)
      // Standing on a tread he breathes as on the floor: everything above the belt lifts by one.
      if (rung !== null && !moving(w) && breath) part(0, 38, 0, -1)
    }
    g.restore()
  }
  const him = rung === null ? { img: art.tho, flat: art.flash.tho, ax: (tho as Cells)[frameOf(w, still)][0], ay: 0, h: SOLE, copy: SOLE }
    : { img: art.climb, flat: art.flash.climb, ax: (rung % CLIMB.across) * CELL, ay: Math.floor(rung / CLIMB.across) * CLIMB.h, h: CLIMB.h, copy: CLIMB.h * CLIMB.down }
  if (rim) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.save(); g.translate(ox, oy); paint(him.flat, him.ax, him.ay, him.h); g.restore() }
  paint(him.img, him.ax, him.ay, him.h)
  // The lamps of the floor he is on; on the stairs those of both, each down to its own floor.
  for (const p of PLACES) {
    const lamp = LOOKS[p.id].light?.lamp
    if (!lamp || (w.lane !== 'stairs' && p.lane !== w.lane)) continue
    const on = lampOn(w, p), away = (p.x + lamp.x - x) * w.face, level = lightOn(lamp, away)
    if (on ? !art.rooms[p.id] || level === 0 : x + FOOT <= p.x || x - FOOT >= p.x + p.w) continue
    g.save()
    g.beginPath(); g.rect(p.x, top(p.lane), p.w, FLOOR); g.clip()
    // As dark as the room, from its post on.
    if (!on) paint(him.img, him.ax, him.ay + him.copy * DARK, him.h)
    else paint(edge(him, level as 1 | 2, lamp.open, rung === null ? Math.round(away / EVERY) * EVERY : away, top(p.lane) + lamp.y - (y - SOLE)), 0, 0, him.h)
    g.restore()
  }
  return (alpha: number) => { g.save(); g.globalAlpha = alpha; paint(him.flat, him.ax, him.ay, him.h); g.restore() }
}

/** Draws the house, or its blueprint with only what is running in colour. */
export function draw(g: CanvasRenderingContext2D, all: Art, v: View, s: Scene, blue = false) {
  const { world: w, still } = s
  const art = blue ? all.blue : all.plain
  g.setTransform(v.k, 0, 0, v.k, 0, 0)
  g.imageSmoothingEnabled = false
  // Beyond the picture the sky and the lawn simply go on.
  g.fillStyle = art.sky; g.fillRect(0, 0, v.w, v.h)
  g.translate(-v.x, -v.y)
  const { night } = art
  g.fillStyle = art.grass; g.fillRect(v.x, night.height - SKY, v.w, 9999)
  if (v.x < WORLD.from) g.drawImage(night, 0, 0, 1, night.height, v.x, -SKY, WORLD.from - v.x, night.height)
  if (v.x + v.w > WORLD.to) g.drawImage(night, night.width - 1, 0, 1, night.height, WORLD.to, -SKY, v.x + v.w - WORLD.to, night.height)
  g.drawImage(night, 0, -SKY)

  const t = still ? 0 : w.now
  const run = Math.floor((t * PACKET.speed) / 1000)
  /** Does something in the corner of every room on screen, never outside it. */
  const each = (what: (p: Place, room: Loaded) => void) => {
    for (const p of PLACES) {
      const y0 = top(p.lane), room = art.rooms[p.id]
      if (!room || p.x > v.x + v.w || p.x + p.w < v.x || y0 > v.y + v.h || y0 + rows(p) < v.y) continue
      g.save()
      g.beginPath(); g.rect(p.x, y0, p.w, rows(p)); g.clip()
      g.translate(p.x, y0)
      what(p, room)
      g.restore()
    }
  }
  const packets = (p: Place, hidden: boolean) => {
    for (const [step, x, y, under] of LOOKS[p.id].leads ?? []) {
      const at = (step + run) % PACKET.every
      if (at < PACKET.length && (hidden || !under)) { g.fillStyle = at === 0 ? colours.data2 : colours.data; g.fillRect(x, y, 1, 1) }
    }
  }
  let warm = (_alpha: number) => {}
  /** In the place of another thing she gets that one's rim. */
  const lit = (s.lit === SPARKLE && w.guest?.instead) || s.lit
  /** `own`: in the colours of the lit room, whatever else is blue or dark. */
  const pen = (p: Place, room: Loaded, own: boolean): Pen => {
    const { at } = LOOKS[p.id].sprites!, atlas = own ? all.plain.rooms[p.id]!.atlas! : room.atlas!, on = own || lampOn(w, p)
    const from = (src: Picture, n: string, dx: number, dy: number) => {
      const [ax, ay, sw, sh, x, y] = (on && at[`${n}.lit`]) || at[n]
      g.drawImage(src, ax, ay, sw, sh, x + dx, y + dy, sw, sh)
    }
    const put = (n: string, dx = 0, dy = 0) => from(atlas, n, dx, dy)
    const rim = (id: string, n: string, dx = 0, dy = 0) => { if (id === lit) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) from(room.halo!, n, dx + ox, dy + oy) }
    const since = (id: string) => (w.reacted[id] === undefined ? Infinity : w.now - w.reacted[id])
    return {
      t, now: w.now, still, blue: blue && !own, lit, drawer: s.drawer, on: (id) => isOn(w, id), since, answer: (id) => (still ? Infinity : since(id)), put, rim,
      home: (n) => s.game?.home(n) ?? true,
      man: { x: Math.round(w.x) - p.x, y: Math.round(rowOf(w)) - CHEST - top(p.lane) },
      warm: (alpha) => { g.save(); g.translate(-p.x, -top(p.lane)); warm(alpha); g.restore() },
      add: (n, dx = 0, dy = 0) => { g.globalCompositeOperation = 'lighter'; put(n, dx, dy); g.globalCompositeOperation = 'source-over' },
      thing: (id, n, dx = 0, dy = 0) => { rim(id, n, dx, dy); put(n, dx, dy) },
    }
  }
  each((p, room) => {
    drawRoom(g, room, w, p)
    if (!blue) packets(p, false)
    if (LOOKS[p.id].draw) LOOKS[p.id].draw!(pen(p, room, false))
  })
  const how = { blue, lit: s.lit, dark: PLACES.filter((p) => LOOKS[p.id].light && !lampOn(w, p)).map((p) => ({ x: p.x, y: top(p.lane), w: p.w, h: rows(p) })) }
  const extra = (layers: readonly string[], up: boolean | null = null) => s.game?.draw(g, layers, up, how)
  extra(['wall'])
  const hall = place('hall'), landing = place('landing')
  /** Stairs or rails; what of them belongs to the landing is as dark as the landing. */
  const flight = (img: Picture) => { for (const half of lampOn(w, landing) ? [0] : [0, STOREY * 2]) g.drawImage(img, 0, half, hall.w, STOREY * 2, hall.x, 0, hall.w, STOREY * 2) }
  flight(art.stairs)
  flight(art.rails)
  g.drawImage(art.roof, 0, -ROOF)

  if (s.tap && w.now - s.tap.at < 450) {
    const k = Math.floor((w.now - s.tap.at) / 150)
    g.fillStyle = colours.glow
    for (const d of [-1, 1]) g.fillRect(s.tap.x + d * (3 + k * 2) - 1, s.tap.y, 3, 1)
  }

  // On the stairs and upstairs he is behind the rails; in the hall he walks past in front of them. So is everything of the game.
  const behind = w.lane !== 'ground'
  extra(['marks', 'row'], true)
  if (behind) warm = drawTho(g, art, w, still)
  if (s.game?.twin) drawTho(g, art, s.game.twin, still, s.lit === SPARKLE)
  extra(['she'], true)
  if (behind || s.game?.up) flight(art.rails)
  extra(['marks', 'row'], false)
  if (!behind) warm = drawTho(g, art, w, still)
  extra(['she'], false)
  for (const p of PLACES) {
    const room = art.rooms[p.id]
    if (!room || !LOOKS[p.id].over) continue
    g.save(); g.translate(p.x, top(p.lane))
    LOOKS[p.id].over!(pen(p, room, false))
    g.restore()
  }
  if (!blue) return
  // Seen through furniture and people: the leads, and everything that is running.
  each((p, room) => {
    if (room.leads) g.drawImage(room.leads, 0, 0)
    packets(p, true)
    if (LOOKS[p.id].running) LOOKS[p.id].running!(pen(p, room, true))
  })
}
