/** Plays the house and the game together, a frame at a time, and holds every frame to what must always be true. */
import assert from 'node:assert/strict'
import { FLOOR, place, STAIRS, STOREY, WALK, WALLS, type Lane, type RoomId } from '../../src/house/layout.ts'
import { fresh, seeded, type Notes } from '../../src/house/game/learn.ts'
import { COLOURS, eyeX, newGame, stepGame, tower, type Game, type View } from '../../src/house/game/game.ts'
import { show, type Item, type Pins } from '../../src/house/game/show.ts'
import { climb, goUse, nearest, newWorld, rowOf, step, type World } from '../../src/house/world.ts'

/** Stands in for the art's tables: her head is 22 up in every frame. */
export const PINS: Pins = { towerAt: {}, sway: {}, headAt: {} }
export const NEAR = { w: 480, h: 300 }, PHONE = { w: 165, h: 300 }, WHOLE = { w: 1440, h: 640 }

const KIND = new Map<string, number>()
function kind(sprite: string) {
  const n = sprite.startsWith('pot-') ? COLOURS.findIndex((c) => sprite.split('-')[1] === c) : /^(grey|fig)\d/.test(sprite) ? 5 + +sprite.replace(/\D/g, '') : /^(run|stand|jump|land|bow|peek)/.test(sprite) ? 10 : -1
  KIND.set(sprite, n)
  return n
}

export class Play {
  w: World = newWorld()
  g: Game
  size: { w: number; h: number } = NEAR
  frames = 0
  /** Every phase and place she was in, in order. */
  log: string[] = []
  last: Item[] = []
  private was: (Item | null)[] = Array(11).fill(null)
  private spare: (Item | null)[] = Array(11).fill(null)
  waiting = false
  /** The visitor has touched something, as in most tests; `false`: nobody is there. */
  handled = true
  private seen: View | null = null
  constructor(seed: number, notes: Notes = fresh(), calm = false) { this.w.calm = calm; this.g = newGame(notes, seeded(seed)) }

  /** The page's camera without its easing. */
  view(): View {
    const { w, h } = this.size, { eye } = this.g
    if (eye === 'held') return this.seen!
    if (w === WHOLE.w) return { x: Math.min(200, Math.max(0, Math.round(this.w.x) - 40)), y: -60, w, h }
    return { x: Math.round(Math.max(0, Math.min(WALLS.right - w, (eye === 'her' ? eyeX(this.g) : this.w.x) - w / 2))), y: Math.round(rowOf(this.w)) - FLOOR, w, h }
  }
  frame(push: -1 | 0 | 1 = 0) {
    const { w, g } = this, x = w.x, lane = w.lane, view = this.seen = this.view()
    step(w, 16, push)
    const moved = w.x, before = g.phase
    stepGame(g, w, view, this.waiting, this.handled)
    assert.equal(w.x, moved, 'the game moved him'); assert.ok(Math.abs(moved - x) <= 1.77)
    this.frames++
    const now = `${g.phase}${g.phase === 'hidden' ? ` ${g.place}` : ''}`
    if (this.log.at(-1) !== now) this.log.push(now)
    this.check(before !== g.phase, lane !== w.lane)
  }
  private check(turned: boolean, floor: boolean) {
    const { w, g } = this, items = show(g, w, PINS), bad = (why: string) => assert.fail(`${why} in ${g.phase} ${g.place}, he is at ${w.x} ${w.lane}`)
    // Where every pot (0-4), every figure (5-9) and she herself (10) is. Messages are only written when something is wrong: this runs a million times.
    const now = this.spare.fill(null)
    let pots = 0, figures = 0
    for (const i of items) {
      if (!Number.isInteger(i.x) || !Number.isInteger(i.y) || i.x < 0 || i.x > WALLS.right || i.y < 0 || i.y > STOREY + FLOOR) bad(`${i.sprite} at ${i.x},${i.y}: no whole unit, or outside the house`)
      const n = KIND.get(i.sprite) ?? kind(i.sprite)
      if (n < 0) continue
      if (n < 5) pots++
      else if (n < 10) figures++
      now[n] = i
    }
    // While she sits, and until the disguise has fallen, her tower is out of sight; as the fourth grey figure she stands where that one stood.
    const sits = g.phase === 'hidden' || g.phase === 'caught'
    if (pots !== (sits || g.phase === 'away' ? 5 - tower(g).length : 5)) bad(`${pots} pots`)
    if (tower(g).length === 0 && items.some((i) => /^(run|jump|land)\d?$/.test(i.sprite))) bad('she runs without a pot')
    if (figures !== (sits && g.place === 'statue' ? 4 : 5)) bad(`${figures} figures`)
    // Nothing jumps: 14 units in 16 ms is the fastest moment of a leap from a shelf.
    if (!w.calm && !turned && !floor && !g.puffs.some((p) => p.since === w.now)) for (let n = 0; n < 11; n++) {
      const i = now[n], old = this.was[n]
      if (i && old && Math.hypot(i.x - old.x, i.y - old.y) > 14) bad(`${i.sprite} jumped from ${old.x},${old.y} to ${i.x},${i.y}`)
    }
    // The row stays behind him: the first 22 units, every other 12 more.
    if (g.march === null) for (const [k, i] of g.row.entries()) if (g.pots[i].s > w.walked - 22 - 12 * k + 1e-6) bad(`pot ${i} is ${w.walked - g.pots[i].s} behind him, number ${k}`)
    if (g.phase === 'hidden' && g.twin) {
      if (g.twin.x < WALK.upper.min || g.twin.x > WALK.upper.max) bad(`the double at ${g.twin.x}`)
      if (w.lane === 'upper' && Math.abs(g.twin.x - w.x) < 25.9) bad(`the double stands in him at ${g.twin.x}`)
    }
    if (w.guest && (w.guest.at < WALK[w.guest.lane].min || w.guest.at > WALK[w.guest.lane].max)) bad(`she is to be used from ${w.guest.at}`)
    this.spare = this.was; this.was = now
    this.last = items
  }
  run(ms: number, push: -1 | 0 | 1 = 0) { for (let t = 0; t < ms; t += 16) this.frame(push) }
  until(done: () => boolean, push: -1 | 0 | 1 = 0, ms = 90000) {
    for (let t = 0; !done(); t += 16) { assert.ok(t < ms, `stuck in ${this.g.phase} ${this.g.place}, he is at ${this.w.x} ${this.w.lane}`); this.frame(push) }
  }
  /** Only with arrow keys, Up, Down and Enter. */
  walk(x: number, lane: Lane) {
    const { w } = this
    if (w.lane === 'stairs') { climb(w, lane); this.until(() => w.lane === lane && !w.goal) }
    if (w.lane !== lane) {
      const end = w.lane === 'ground' ? STAIRS.foot : STAIRS.top
      this.until(() => Math.abs(w.x - end) < 5, w.x < end ? 1 : -1)
      climb(w, lane)
      this.until(() => w.lane === lane && !w.goal)
    }
    this.until(() => Math.abs(w.x - x) < 2, w.x < x ? 1 : -1)
  }
  /** Finds her where she is, by a tap on her or with the keys alone. */
  find(keys: boolean) {
    const { w, g } = this
    this.until(() => g.phase === 'hidden')
    const n = g.found
    if (!keys) {
      // She may come out by herself while he is far off: then he goes after her again.
      this.until(() => { if (g.found === n && w.guest && !w.goal && w.mode === 'stand') goUse(w, 'sparkle'); return g.found > n })
    } else if (g.place === 'double') {
      if (w.lane !== 'upper') this.walk(STAIRS.top, 'upper')
      this.until(() => g.found > n, g.twin!.x > w.x ? 1 : -1)
    } else for (let tries = 0; g.found === n; tries++) {
      assert.ok(tries < 5, `cannot find ${g.place}`)
      this.until(() => g.phase === 'hidden')
      const { at, lane } = w.guest!
      this.walk(at, lane)
      if (w.guest?.at !== at) continue
      this.frame(); assert.equal(nearest(w), 'sparkle', `Enter does not mean ${g.place}`)
      goUse(w, 'sparkle'); this.run(900)
    }
  }
  /** He walks towards the paint until she takes it. */
  theft() { this.until(() => this.g.phase !== 'before', 1) }
  from(room: RoomId) { return place(room).x }
  to(room: RoomId) { return place(room).x + place(room).w }
  lane(room: RoomId) { return place(room).lane }
  /** Four found, he stands upstairs at `x`, and the double is there. */
  double(x: number) {
    this.theft(); for (let i = 0; i < 4; i++) this.find(false)
    if (this.w.lane === 'stairs') this.until(() => this.w.lane !== 'stairs')
    this.w.lane = 'upper'; this.w.x = x; this.w.goal = null
    this.g.trail = []; this.was.fill(null)
    for (const pot of this.g.pots) pot.hop = null
    this.until(() => this.g.phase === 'hidden' && this.g.twin !== null)
  }
  round(keys = false) { while (this.g.found < 5) this.find(keys) }
}
