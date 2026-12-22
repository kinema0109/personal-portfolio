import { blueprint, flat, load, type Extras, type Picture } from '../draw'
import { LOOKS } from '../rooms/looks'
import type { World } from '../world.ts'
import type { Game } from './game.ts'
import table from './game.json'
import gameUrl from './game.png'
import { SPARKLE } from './places.ts'
import { secondTho, show, type Item } from './show.ts'

/** The game's picture, as a blueprint, and as flat silhouettes for the rim. It holds everything twice: the lower half is for rooms without their lamp. */
export interface GameArt { plain: Picture; blue: Picture; halo: Picture }
export async function loadGame(glow: string): Promise<GameArt> {
  const plain = await load(gameUrl)
  return { plain, blue: blueprint(plain), halo: flat(plain, glow) }
}

const SPRITES = table.sprites as Record<string, number[]>
/** What the rooms draw themselves while it stands in its place. */
const ROOMS = new Set(Object.values(LOOKS).flatMap((l) => Object.keys(l.sprites?.at ?? {})))
const RIM = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export function extras(game: Game, w: World, art: GameArt): Extras {
  const items = show(game, w, table), home = new Set(items.filter((i) => i.home).map((i) => i.sprite))
  // Looked up here and not while drawing: a name that does not exist fails before anything is on the canvas.
  const own = items.filter((i) => !i.home || !ROOMS.has(i.sprite)).map((i) => {
    // A mark on the floor is two units of its pot's paint.
    const mark = i.sprite.startsWith('mark-'), [ax, ay, sw, sh, dx, dy] = SPRITES[i.sprite.replace('mark', 'pot')]
    return { ...i, cell: mark ? [ax, ay + 3, 2, 1, -1, -1] : [ax, ay, sw, sh, dx, dy] }
  })
  const one = (g: CanvasRenderingContext2D, img: Picture, { cell: [ax, ay, sw, sh, dx, dy], x, y, flip }: Item & { cell: number[] }, half: number, ox = 0, oy = 0) => {
    g.save()
    g.translate(x + ox, y + oy)
    if (flip) { g.translate(1, 0); g.scale(-1, 1) }
    g.drawImage(img, ax, ay + (half * img.height) / 2, sw, sh, dx, dy, sw, sh)
    g.restore()
  }
  return {
    home: (sprite) => home.has(sprite),
    twin: secondTho(game, w),
    up: own.some((i) => i.up),
    draw(g, layers, up, { blue, lit, dark }) {
      const now = own.filter((i) => layers.includes(i.layer) && (up === null || !!i.up === up))
      if (!now.length) return
      const img = blue ? art.blue : art.plain
      for (const i of now) {
        if (i.hers && lit === SPARKLE && !w.guest?.instead) for (const [ox, oy] of RIM) one(g, art.halo, i, 0, ox, oy)
        one(g, img, i, 0)
      }
      for (const r of dark) {
        g.save()
        g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip()
        for (const i of now) one(g, img, i, 1)
        g.restore()
      }
    },
  }
}
