import climbUrl from './art/climb.png'
import nightUrl from './art/night.png'
import roofUrl from './art/roof.png'
import stairsUrl from './art/stairs-front.png'
import thoUrl from './art/tho.png'
import tho from './art/tho.json'
import { climbed, place, PLACES, STOREY, top, WORLD, type RoomId } from './layout.ts'
import { PALETTE } from './palette.ts'
import { LOOKS } from './rooms/looks'
import { climbPose, HIP, isOn, lean, rowOf, walkPose, type World } from './world.ts'

/**
 * Draws the house on a canvas of one pixel per scene unit; CSS enlarges it in whole device pixels, so nothing in it can
 * have another pixel size. How the art was made and what a room delivers: docs/PIXEL_HOUSE_TRIAL.md.
 */
const HALO = PALETTE.light.halo

/** Where a sprite lies in its atlas, and where its top left corner stands in the room. */
type Cells = Record<string, number[]>

/** One room's pictures. Everything counts from the room's own top left corner. */
export interface Look {
  /** Drawn first, in this order: the empty shell, then what is painted over it. */
  layers: readonly (readonly [src: string, x: number, y: number])[]
  /** The light of a lamp that can be switched: drawn while thing `by` is on, a flat shade over the room while it is off. */
  light?: { src: string; x: number; y: number; by: string }
  sprites?: { src: string; at: Cells }
  /** Places the sprites, every frame. */
  draw?(pen: Pen): void
}
export interface Pen {
  g: CanvasRenderingContext2D
  /** The house's clock in ms; it stands still with reduced motion. */
  t: number
  still: boolean
  on(id: string): boolean
  /** Ms since a thing was last used. */
  since(id: string): number
  put(sprite: string, dx?: number, dy?: number): void
  /** The same, with a one-pixel rim round it while thing `id` is pointed at. */
  thing(id: string, sprite: string, dx?: number, dy?: number): void
}

interface Loaded { layers: HTMLImageElement[]; light?: HTMLImageElement; atlas?: HTMLImageElement; halo?: HTMLCanvasElement }
export interface Art { night: HTMLImageElement; roof: HTMLImageElement; stairs: HTMLImageElement; tho: HTMLImageElement; climb: HTMLImageElement; rooms: Record<RoomId, Loaded> }

const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i }
/** An atlas as flat silhouettes: for the rim round what is pointed at. */
function flat(img: HTMLImageElement, colour: string) {
  const c = document.createElement('canvas')
  c.width = img.width; c.height = img.height
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  g.globalCompositeOperation = 'source-in'
  g.fillStyle = colour
  g.fillRect(0, 0, c.width, c.height)
  return c
}
async function loadRoom(look: Look): Promise<Loaded> {
  const [layers, light, atlas] = await Promise.all([
    Promise.all(look.layers.map(([src]) => load(src))), look.light && load(look.light.src), look.sprites && load(look.sprites.src),
  ])
  return { layers, light, atlas, halo: atlas && flat(atlas, HALO) }
}
export async function loadArt(): Promise<Art> {
  const [night, roof, stairs, man, climb, ...rooms] = await Promise.all([
    load(nightUrl), load(roofUrl), load(stairsUrl), load(thoUrl), load(climbUrl), ...PLACES.map((p) => loadRoom(LOOKS[p.id])),
  ])
  return { night, roof, stairs, tho: man, climb, rooms: Object.fromEntries(PLACES.map((p, i) => [p.id, rooms[i]])) as Record<RoomId, Loaded> }
}

export interface View { x: number; y: number; w: number; h: number }
export interface Scene { world: World; lit: string | null; still: boolean; tap: { x: number; y: number; at: number } | null }

/** Column of his cell that stands on `world.x`, facing right; and the row of a climb cell his body stands on. */
const FOOT = 24
const SOLE = 73
const CLIMB = { w: 52, h: 88, across: 18 }
/** Rows of the night picture above the house, and of the roof picture. */
const SKY = 420
const ROOF = 100

function drawTho(g: CanvasRenderingContext2D, art: Art, w: World, still: boolean) {
  const x = Math.round(w.x)
  const y = Math.round(rowOf({ ...w, x }))
  const rung = w.lane === 'stairs' ? climbPose(x, w.face) : null
  if (rung === null || climbed(x) <= 0) { g.fillStyle = PALETTE.shade.feet; g.fillRect(x - 12, y - 1, 25, 2) }
  g.save()
  g.translate(x, y - SOLE)
  if (w.face === -1) { g.translate(1, 0); g.scale(-1, 1) }
  const idle = (w.now - w.since) % 3900
  const breath = !still && Math.floor(idle / 950) % 2 === 1
  if (rung !== null) {
    const ax = (rung % CLIMB.across) * CLIMB.w, ay = Math.floor(rung / CLIMB.across) * CLIMB.h
    g.drawImage(art.climb, ax, ay, CLIMB.w, CLIMB.h, -FOOT, 0, CLIMB.w, CLIMB.h)
    // Standing on a tread he breathes as on the floor: everything above the belt lifts by one.
    if (w.mode === 'stand' && breath) g.drawImage(art.climb, ax, ay, CLIMB.w, 38, -FOOT, -1, CLIMB.w, 38)
  } else {
    const { frame, past } = walkPose(w.walked)
    const name = w.mode === 'walk' ? `walk${frame}` : w.mode === 'use' ? 'reach' : still ? 'idle0' : idle > 3780 ? 'idle2' : breath ? 'idle1' : 'idle0'
    const [ax, ay, sw, sh] = (tho as Cells)[name]
    if (w.mode !== 'walk') g.drawImage(art.tho, ax, ay, sw, sh, -FOOT, 0, sw, sh)
    else {
      // One drawn frame lasts five units of floor. Leaning its legs by up to two keeps the planted shoe where it is.
      g.drawImage(art.tho, ax, ay, sw, HIP, -FOOT, 0, sw, HIP)
      for (let row = HIP; row < sh; row++) g.drawImage(art.tho, ax, ay + row, sw, 1, lean(row, past) - FOOT, row, sw, 1)
    }
  }
  g.restore()
}

export function draw(g: CanvasRenderingContext2D, art: Art, v: View, s: Scene) {
  const { world: w, still } = s
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.imageSmoothingEnabled = false
  // Beyond the picture the sky and the lawn simply go on.
  g.fillStyle = PALETTE.night.sky; g.fillRect(0, 0, v.w, v.h)
  g.translate(-v.x, -v.y)
  const { night } = art
  g.fillStyle = PALETTE.garden.grass; g.fillRect(v.x, night.height - SKY, v.w, 9999)
  if (v.x < WORLD.from) g.drawImage(night, 0, 0, 1, night.height, v.x, -SKY, WORLD.from - v.x, night.height)
  if (v.x + v.w > WORLD.to) g.drawImage(night, night.width - 1, 0, 1, night.height, WORLD.to, -SKY, v.x + v.w - WORLD.to, night.height)
  g.drawImage(night, 0, -SKY)

  const shades: [number, number, number, number][] = []
  for (const p of PLACES) {
    const y0 = top(p.lane)
    if (p.x > v.x + v.w || p.x + p.w < v.x || y0 > v.y + v.h || y0 + STOREY < v.y) continue
    const look = LOOKS[p.id], room = art.rooms[p.id]
    g.save()
    g.beginPath(); g.rect(p.x, y0, p.w, STOREY); g.clip()
    g.translate(p.x, y0)
    room.layers.forEach((img, i) => g.drawImage(img, look.layers[i][1], look.layers[i][2]))
    if (look.light && isOn(w, look.light.by)) g.drawImage(room.light!, look.light.x, look.light.y)
    else if (look.light) shades.push([p.x, y0, p.w, STOREY])
    const put = (src: CanvasImageSource, n: string, dx: number, dy: number) => {
      const [ax, ay, sw, sh, x, y] = look.sprites!.at[n]
      g.drawImage(src, ax, ay, sw, sh, x + dx, y + dy, sw, sh)
    }
    look.draw?.({
      g, t: still ? 0 : w.now, still, on: (id) => isOn(w, id), since: (id) => w.now - (w.reacted[id] ?? -1e9),
      put: (n, dx = 0, dy = 0) => put(room.atlas!, n, dx, dy),
      thing: (id, n, dx = 0, dy = 0) => {
        if (id === s.lit) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(room.halo!, n, dx + ox, dy + oy)
        put(room.atlas!, n, dx, dy)
      },
    })
    g.restore()
  }
  g.drawImage(art.roof, 0, -ROOF)

  if (s.tap && w.now - s.tap.at < 450) {
    const k = Math.floor((w.now - s.tap.at) / 150)
    g.fillStyle = HALO
    for (const d of [-1, 1]) g.fillRect(s.tap.x + d * (3 + k * 2) - 1, s.tap.y, 3, 1)
  }

  drawTho(g, art, w, still)
  // On the stairs he is behind their rails, and behind the upper floor until he has come through it.
  if (w.lane === 'stairs') g.drawImage(art.stairs, place('hall').x, 0)

  // Lights out: one flat shade over the room.
  g.fillStyle = PALETTE.shade.off
  for (const r of shades) g.fillRect(...r)
}
