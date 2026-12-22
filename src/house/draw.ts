import atlasUrl from './art/house-atlas.png'
import bgUrl from './art/house-bg.png'
import data from './art/house-atlas.json'
import { DOOR, FIGURES, SEAT, sitPose, sparklePlace, STRIDE, type Thing, type World } from './world'

/**
 * Draws the house on a canvas of one pixel per scene unit; CSS enlarges it in whole device pixels, so
 * nothing in the room can have another pixel size. How the art was made: docs/PIXEL_HOUSE_TRIAL.md.
 */
const sprites = data.sprites as unknown as Record<string, [ax: number, ay: number, w: number, h: number, x: number, y: number]>
const [BX, BY, BW, BH] = data.world
const { L, R } = data.rooms
const HALO = '#f4dca8'
const NIGHT = 'rgb(10 12 30 / 0.5)'

export interface Art { bg: HTMLImageElement; atlas: HTMLImageElement; halo: HTMLCanvasElement; warm: HTMLCanvasElement }

const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i }
/** The atlas as flat silhouettes: for the rim round what is pointed at, and the flash of a sun. */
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
  const [bg, atlas] = await Promise.all([load(bgUrl), load(atlasUrl)])
  return { bg, atlas, halo: flat(atlas, HALO), warm: flat(atlas, '#ffe27a') }
}

export interface View { x: number; y: number; w: number; h: number }
export interface Scene { world: World; lit: Thing | null; still: boolean; arrow: boolean; zombie: number | null; slime: number | null; tap: { x: number; at: number } | null }

const since = (w: World, id: Thing) => w.now - (w.reacted[id] ?? -1e9)
const flip = (now: number, ms: number) => Math.floor(now / ms) % 2 === 0

/** Column of his cell (64 wide) that stands on `world.x`, facing left. */
const FOOT = 34
/** The floor line he walks on, just in front of the furniture. */
const FLOOR = 151

export function draw(g: CanvasRenderingContext2D, art: Art, v: View, s: Scene) {
  const { world: w, still } = s
  const t = still ? 0 : w.now
  type Part = [name: string, dx?: number, dy?: number]
  const put = ([n, dx = 0, dy = 0]: Part, src: CanvasImageSource = art.atlas) => {
    const [ax, ay, sw, sh, x, y] = sprites[n]
    g.drawImage(src, ax, ay, sw, sh, x + dx, y + dy, sw, sh)
  }
  /** A thing drawn from parts; pointed at, it gets a one-pixel rim round its own shape. */
  const thing = (id: Thing | null, parts: Part[]) => {
    if (id && id === s.lit)
      for (const [n, dx = 0, dy = 0] of parts)
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put([n, dx + ox, dy + oy], art.halo)
    parts.forEach((p) => put(p))
  }

  g.setTransform(1, 0, 0, 1, 0, 0)
  g.imageSmoothingEnabled = false
  g.fillStyle = '#141830'; g.fillRect(0, 0, v.w, v.h)
  g.translate(-v.x, -v.y)
  g.fillStyle = '#17261f'; g.fillRect(v.x, 166, v.w, 2000)
  g.drawImage(art.bg, BX, BY)

  // Window: the night walkers of the present room, clipped to the glass, then the glazing bars.
  g.save()
  g.beginPath(); g.rect(26, 22, 74, 70); g.clip()
  if (s.zombie !== null) put([flip(w.now, 300) ? 'zombieA' : 'zombieB', -Math.round(((w.now - s.zombie) / 8000) * 88)])
  if (s.slime !== null) {
    const age = w.now - s.slime
    const k = (age % 700) / 700
    const up = k < 0.15 || k > 0.85 ? 0 : k < 0.3 || k > 0.7 ? 3 : 6
    put([up ? 'slimeAir' : 'slimeLand', Math.round((age / 7000) * 90), -up])
  }
  g.restore()
  put(['mullions'])

  // Study
  const bob = flip(t, 1000) ? 0 : -1
  thing('flower', [['flower'], ['flowerHead', 0, since(w, 'flower') < 240 ? -2 : bob]])
  put(['shroom', flip(t, 800) ? 0 : 1])
  thing('drawer', [['drawer']])
  thing('pylon', w.power ? [['pylonBase'], ['crystal', 0, flip(t, 900) ? 0 : -1]] : [['pylonBase'], ['pylonDark']])
  if (w.power) put([flip(t, 3000) ? 'rgbA' : 'rgbB'])
  thing('pc', [['pc']])
  if (w.power) put([flip(t, 2500) ? 'screenA' : 'screenB'])
  else { g.fillStyle = '#0b0e16'; g.fillRect(198, 74, 40, 26) }

  const seated = w.mode === 'seated'
  if (seated) {
    const breath = flip(t, 1800) ? 0 : 1
    put(['seatBody', 0, breath]); put([w.power && flip(t, 200) && t % 2400 < 1500 ? 'handB' : 'handA', 0, breath])
  }
  thing('chair', [['chair']])
  thing('fan', [['fan']])
  put([w.fan && w.power && !still && flip(t, 90) ? 'fanB' : 'fanA'])
  thing('album', [['album']])

  // Sparxie on the ladder: a rung up, a rung down; used, she scrambles to the top and back.
  const go = since(w, 'sparxie')
  let climb = Math.max(0, Math.min(1, ((t % 5200) / 1300) < 2 ? (t % 5200) / 700 : 1 - ((t % 5200) - 2600) / 700)) * 11
  if (go < 2600) climb = Math.max(climb, go < 500 ? (go / 500) * 38 : go < 1900 ? 38 : ((2600 - go) / 700) * 38)
  climb = Math.round(climb)
  thing('sparxie', [['sparxie', climb % 4 === 1 ? 1 : climb % 4 === 3 ? -1 : 0, -climb]])

  // Workshop
  thing('lamp', [['lamp']])
  if (w.lamp) put(['lampLit'])
  thing('paint', Array.from({ length: FIGURES }, (_, i): Part => {
    // The last one done sets the whole row hopping.
    const hop = w.painted === FIGURES ? since(w, 'paint') - i * 110 : i === w.painted - 1 ? since(w, 'paint') : 1e9
    return [i < w.painted ? `done${i}` : `mini${i}`, 0, hop > 0 && hop < 260 ? -3 : 0]
  }))
  thing('toolbox', [[w.toolbox ? 'boxOpen' : 'boxShut']])
  const flinch = since(w, 'seer')
  const beat = Math.floor(t / 420) % 9
  thing('seer', [flinch < 900 ? ['seer3', -2, flinch < 140 ? -4 : 0] : [beat === 8 ? 'seer3' : `seer${[0, 1, 0, 1, 2, 1, 0, 2][beat]}`]])
  put(['magnifier'])
  if (flinch < 700 && !still) {
    // The brush slips: a few drops of paint fly and fall on the bench.
    const k = flinch / 1000
    ;['#c4413a', '#edc567', '#3b8f86', '#c4413a', '#8a5cc4'].forEach((c, i) => {
      g.fillStyle = c
      g.fillRect(Math.round(578 + (i * 17 - 22) * k), Math.min(102, Math.round(86 - (70 + i * 9) * k + 240 * k * k)), 2, 2)
    })
  }
  const twin = since(w, 'alpha')
  if (twin < 1800) {
    // Somebody identical looks out from behind him, and is gone again.
    const k = twin < 400 ? twin / 400 : twin < 1300 ? 1 : (1800 - twin) / 500
    put(['alpha0', Math.round(26 * k)])
  }
  thing('alpha', [[flip(t, 1600) ? 'alpha0' : 'alpha1']])
  const shake = since(w, 'ball')
  const wob = shake < 1500 && shake % 500 < 250 ? (shake % 500 < 125 ? -2 : 2) : 0
  thing('ball', [['stand'], ['ball', wob]])
  if (shake > 1500 && shake < 1900) for (const [x, y] of [[826, 92], [838, 88], [850, 92]]) { g.fillStyle = '#edc567'; g.fillRect(x, y, 1, 3); g.fillRect(x - 1, y + 1, 3, 1) }

  if (s.arrow) {
    // One room fills a phone, so the doorway says that there is another.
    const out = w.x < DOOR ? 1 : -1
    const x = (out === 1 ? DOOR - 13 : DOOR + 17) + (flip(t, 600) ? 0 : out)
    g.fillStyle = HALO
    for (let i = -4; i <= 4; i++) g.fillRect(x + out * (4 - Math.abs(i)), 84 + i, 2, 1)
  }

  for (const sun of w.suns) {
    const age = w.now - sun.born
    const k = Math.min(1, age / 700)
    let x = 32 + (sun.x - 32) * k
    let y = 90 + (134 - 90) * k - Math.sin(k * Math.PI) * 22
    if (sun.taken !== null) { const f = Math.min(1, (w.now - sun.taken) / 400); x += (w.x - 7 - x) * f; y += (90 - y) * f }
    else if (age > 8200 && flip(age, 100)) continue
    const n = flip(t, 350) ? 'sunA' : 'sunB'
    put([n, Math.round(x) - sprites[n][4], Math.round(y) - sprites[n][5]])
  }

  // Sparkle: asked, she flickers into her other half and back.
  const p = sparklePlace(w)
  const trick = since(w, 'sparkle')
  const nod = flip(t, 1100) ? 0 : 1
  const doll = trick < 900 && Math.floor(trick / 150) % 2 === 0 ? 'sparxie' : 'sparkle'
  const place: Part = [doll, p.x - sprites[doll][4], p.y - sprites[doll][5] + (doll === 'sparxie' ? -4 : 0) + nod]
  thing('sparkle', [place])

  if (s.tap && w.now - s.tap.at < 450) {
    const k = Math.floor((w.now - s.tap.at) / 150)
    g.fillStyle = HALO
    for (const d of [-1, 1]) g.fillRect(s.tap.x + d * (3 + k * 2) - 1, FLOOR, 3, 1)
  }

  if (!seated) {
    const pose = sitPose(w)
    const idle = (w.now - w.since) % 3900
    const name =
      pose !== null ? (pose < 0.5 ? 'sit0' : 'sit1')
      : w.mode === 'walk' ? `walk${Math.floor(w.walked / STRIDE) % 8}`
      : w.mode === 'use' ? 'reach'
      : still ? 'idle0' : idle > 3780 ? 'idle2' : flip(idle, 950) ? 'idle0' : 'idle1'
    const [ax, ay, sw, sh] = sprites[name]
    // Sitting down slides him back onto the chair as his knees bend.
    const x = Math.round(w.x) + (pose !== null ? Math.round((SEAT - 2 - w.x) * pose) : 0)
    const y = FLOOR - sh - (pose !== null ? Math.round(3 * pose) : 0)
    const him = (src: CanvasImageSource) => {
      g.save()
      if (w.face === 1) { g.translate(x + FOOT, y); g.scale(-1, 1) } else g.translate(x - FOOT, y)
      g.drawImage(src, ax, ay, sw, sh, 0, 0, sw, sh)
      g.restore()
    }
    g.fillStyle = 'rgb(8 10 22 / 0.45)'; g.fillRect(x - 13, FLOOR - 1, 26, 2)
    him(art.atlas)
    const glow = w.now - w.charged
    if (glow < 420) { g.globalAlpha = glow < 210 ? 0.5 : 0.25; him(art.warm); g.globalAlpha = 1 }
  }

  // Lights out: one flat shade over that room only.
  g.fillStyle = NIGHT
  if (!w.power) g.fillRect(L, -31, DOOR - L, 187)
  if (!w.lamp) g.fillRect(DOOR + 8, -31, R - DOOR - 8, 187)
}

/** World limits the camera may show, and the rooms' own edges for a screen narrower than a room. */
export const HOUSE = { left: L - 10, right: R + 10, top: BY, bottom: BY + BH, width: BW } as const
