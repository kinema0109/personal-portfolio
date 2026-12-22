import atlasUrl from './art/house-atlas.png'
import bgUrl from './art/workshop-bg.png'
import glowUrl from './art/workshop-glow.png'
import data from './art/house-atlas.json'
import { HIP, lean, ROOM, walkPose, type Thing, type World } from './world'

/**
 * Draws the workshop on a canvas of one pixel per scene unit; CSS enlarges it in whole device pixels, so
 * nothing in the room can have another pixel size. How the art was made: docs/PIXEL_HOUSE_TRIAL.md.
 */
const sprites = data.sprites as unknown as Record<string, [ax: number, ay: number, w: number, h: number, x: number, y: number]>
const HALO = '#f4dca8'
const NIGHT = 'rgb(10 12 30 / 0.4)'

export interface Art { bg: HTMLImageElement; glow: HTMLImageElement; atlas: HTMLImageElement; halo: HTMLCanvasElement }

const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i }
/** The atlas as flat silhouettes: for the rim round what is pointed at. */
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
export async function loadArt(): Promise<Art> {
  const [bg, glow, atlas] = await Promise.all([load(bgUrl), load(glowUrl), load(atlasUrl)])
  return { bg, glow, atlas, halo: flat(atlas, HALO) }
}

export interface View { x: number; y: number; w: number; h: number }
export interface Scene { world: World; lit: Thing | null; still: boolean; tap: { x: number; at: number } | null }

const since = (w: World, id: Thing) => w.now - (w.reacted[id] ?? -1e9)
const flip = (now: number, ms: number) => Math.floor(now / ms) % 2 === 0

/** Column of his cell that stands on `world.x`, facing right. */
const FOOT = 24
/** The row under his shoes. */
const FLOOR = 187

export function draw(g: CanvasRenderingContext2D, art: Art, v: View, s: Scene) {
  const { world: w, still } = s
  const t = still ? 0 : w.now
  type Part = [name: string, dx?: number, dy?: number]
  const put = ([n, dx = 0, dy = 0]: Part, src: CanvasImageSource = art.atlas) => {
    const [ax, ay, sw, sh, x, y] = sprites[n]
    g.drawImage(src, ax, ay, sw, sh, x + dx, y + dy, sw, sh)
  }
  /** Pointed at, a thing gets a one-pixel rim round its own shape. */
  const thing = (id: Thing, part: Part) => {
    const [n, dx = 0, dy = 0] = part
    if (id === s.lit) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put([n, dx + ox, dy + oy], art.halo)
    put(part)
  }

  g.setTransform(1, 0, 0, 1, 0, 0)
  g.imageSmoothingEnabled = false
  // Plain night beside the finished part.
  g.fillStyle = '#141830'; g.fillRect(0, 0, v.w, v.h)
  g.translate(-v.x, -v.y)
  g.beginPath(); g.rect(0, 0, ROOM.w, ROOM.h); g.save(); g.clip()
  g.drawImage(art.bg, 0, 0)
  if (w.lamp) g.drawImage(art.glow, data.glow[0], data.glow[1])

  // Sparxie on the ladder: a rung up, a rung down; used, she scrambles to the top and back.
  const go = since(w, 'sparxie')
  let climb = Math.max(0, Math.min(1, ((t % 5200) / 1300) < 2 ? (t % 5200) / 700 : 1 - ((t % 5200) - 2600) / 700)) * 11
  if (go < 2600) climb = Math.max(climb, go < 500 ? (go / 500) * 38 : go < 1900 ? 38 : ((2600 - go) / 700) * 38)
  climb = Math.round(climb)
  thing('sparxie', ['sparxie', climb % 4 === 1 ? 1 : climb % 4 === 3 ? -1 : 0, -climb])

  thing('lamp', [w.lamp ? 'lampOn' : 'lampOff'])
  const flinch = since(w, 'seer')
  const beat = Math.floor(t / 420) % 9
  thing('seer', flinch < 900 ? ['seer3', -2, flinch < 140 ? -4 : 0] : [beat === 8 ? 'seer3' : `seer${[0, 1, 0, 1, 2, 1, 0, 2][beat]}`])
  if (flinch < 700 && !still) {
    // The brush slips: a few drops of paint fly and fall on the bench.
    const k = flinch / 1000
    ;['#c4413a', '#edc567', '#3b8f86', '#c4413a', '#8a5cc4'].forEach((c, i) => {
      g.fillStyle = c
      g.fillRect(Math.round(266 + (i * 17 - 22) * k), Math.min(147, Math.round(136 - (70 + i * 9) * k + 240 * k * k)), 2, 2)
    })
  }

  if (s.tap && w.now - s.tap.at < 450) {
    const k = Math.floor((w.now - s.tap.at) / 150)
    g.fillStyle = HALO
    for (const d of [-1, 1]) g.fillRect(s.tap.x + d * (3 + k * 2) - 1, FLOOR, 3, 1)
  }

  const idle = (w.now - w.since) % 3900
  const { frame, past } = walkPose(w.walked)
  const name = w.mode === 'walk' ? `walk${frame}` : w.mode === 'use' ? 'reach'
    : still ? 'idle0' : idle > 3780 ? 'idle2' : flip(idle, 950) ? 'idle0' : 'idle1'
  const [ax, ay, sw, sh] = sprites[name]
  const x = Math.round(w.x)
  g.fillStyle = 'rgb(8 10 22 / 0.45)'; g.fillRect(x - 12, FLOOR - 1, 25, 2)
  g.save()
  g.translate(x, FLOOR - sh)
  if (w.face === -1) { g.translate(1, 0); g.scale(-1, 1) }
  if (w.mode !== 'walk') g.drawImage(art.atlas, ax, ay, sw, sh, -FOOT, 0, sw, sh)
  else {
    // One drawn frame lasts five units of floor. Leaning its legs by up to two keeps the planted shoe where it is.
    g.drawImage(art.atlas, ax, ay, sw, HIP, -FOOT, 0, sw, HIP)
    for (let row = HIP; row < sh; row++) g.drawImage(art.atlas, ax, ay + row, sw, 1, lean(row, past) - FOOT, row, sw, 1)
  }
  g.restore()

  // Lights out: one flat shade over the room.
  if (!w.lamp) { g.fillStyle = NIGHT; g.fillRect(0, 0, ROOM.w, ROOM.h) }
  g.restore()
}
