/**
 * Walks through the whole house (house.html) by keyboard and by tap at 1440, 768 and 390 px (what a browser leaves of a phone's screen), with and without reduced
 * motion: into every room and back, up and down the stairs, a change of mind in the middle of them, every thing used, also from
 * the steps of the stairs, and what it opens closed again. Then the robot's requests, every page a dialog can show, the X-ray, the Tab order, the view of the
 * whole house at six sizes, the Seer's panel, whole rounds of the small game, and the frame rate with a slowed CPU.
 * The walks do not wait for the screen: the page takes five steps of 50 ms (the longest it allows itself) in every frame, and goes at the real
 * pace while a finger is down; where an arrow is to be let go it stands until the key is up. They paint nothing, for they never look at a pixel: the pictures
 * are same-picture.mjs's. One walk and the frame rate run as the visitor sees them.
 * Needs: npm install --no-save --package-lock=false playwright
 * Run:   node scripts/verify-house.mjs [URL] [WORDS]   (default: the dev server's /house.html; a file:// URL works;
 *        WORDS runs only the parts whose name holds them; `frames` is the frame rate alone, `walks` everything else)
 */
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { en } from '../src/content/i18n/en.ts'
import { ALL } from '../src/house/camera.ts'
import { site } from '../src/content/site.ts'
import { FLOOR, place, PLACES, STAIRS, STOREY, top, WALK } from '../src/house/layout.ts'
import { pageOf } from '../src/house/pages.ts'
import { REQUESTS } from '../src/house/robot.ts'
import { SPOTS } from '../src/house/world.ts'

const url = process.argv[2] ?? 'http://localhost:5179/house.html'
// The phone is an iPhone 14 with the browser's own bars. MORE: the smallest screen the panels are made for, and the same phone without the bars.
const SIZES = [[1440, 900, 1, false], [768, 1024, 2, true], [390, 664, 3, true]], MORE = [[375, 548, 2, true], [390, 844, 3, true]]
const called = ([w, h]) => (MORE.some((m) => m[0] === w && m[1] === h) ? `${w}x${h}` : `${w}`)
const middle = (id) => { const p = PLACES.find((q) => q.id === id); return { x: p.x + p.w / 2, lane: p.lane } }
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const check = (ok, message) => { if (!ok) throw Error(message) }

const opening = []
/** `seed`: with the small game, and with these draws. Else its picture does not load, and the house has to be whole without it. */
async function open([width, height, deviceScaleFactor, touch], extra = {}, fast = true, seed = null) {
  const from = performance.now()
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: touch, isMobile: touch, locale: 'en-US', ...extra })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  if (fast) await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    let now = 1, queue = new Map(), id = 0, down = false
    window.__raf = raf
    performance.now = () => now
    window.requestAnimationFrame = (f) => { queue.set(++id, f); return id }
    window.cancelAnimationFrame = (i) => queue.delete(i)
    for (const [type, is] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) addEventListener(type, () => { down = is }, true)
    // `__mark`: where he walks to with the arrow held, and whether that is to the right. The key counts for one step at least.
    const there = () => { const m = window.__mark, { x } = window.__house?.world ?? {}; return m?.steps > 0 && (m.right ? x >= m.to : x <= m.to) }
    window.__there = there
    addEventListener('keydown', () => { if (window.__mark) window.__mark.steps ??= 0 }, true)
    addEventListener('keyup', () => { window.__mark = null }, true)
    const turn = () => {
      raf(turn)
      for (let n = 0; n < 5 && !there(); n++) {
        const slow = down || window.__slow, run = queue
        now += slow ? 16 : 50; queue = new Map()
        for (const f of run.values()) f(now)
        if (window.__mark?.steps >= 0) window.__mark.steps++
        if (slow) break
      }
    }
    raf(turn)
    for (const paint of ['drawImage', 'fillRect']) { const real = CanvasRenderingContext2D.prototype[paint]; CanvasRenderingContext2D.prototype[paint] = function (...a) { if (!window.__house) real.apply(this, a) } }
    addEventListener('DOMContentLoaded', () => { document.head.append(Object.assign(document.createElement('style'), { textContent: 'canvas { visibility: hidden }' })) })
  })
  if (seed === null) await page.addInitScript(() => {
    const { decode } = HTMLImageElement.prototype
    HTMLImageElement.prototype.decode = async function () { await decode.call(this); if (this.width === 256 && this.height === 528) throw Error('left out by the test') }
  })
  await page.goto(seed === null ? url : `${url}?seed=${seed}`)
  await page.waitForFunction((g) => window.__house?.cam() != null && (!g || window.__house.game() != null), seed !== null)
  await watchWalk(page)
  opening.push(performance.now() - from)
  return page
}
/** Every frame: he is on a floor or on the stairs, inside the house, on screen, and never jumps. */
const watchWalk = (page) => page.evaluate(([walk, stairs]) => {
  const { world: w, row } = window.__house
  let x = w.x, y = row(), away = false
  const m = window.__walk = { out: null, jump: 0, lanes: {}, unseen: 0, worst: 0 }
  const watch = () => {
    const h = window.__house, c = h.cam()
    const [a, b] = w.lane === 'stairs' ? [stairs.top, stairs.foot] : [walk[w.lane].min, walk[w.lane].max]
    if (w.x < a || w.x > b) m.out = `${w.lane} ${w.x}`
    m.jump = Math.max(m.jump, Math.abs(w.x - x), Math.abs(row() - y) / 2)
    m.lanes[w.lane] = 1
    const sx = (w.x - c.x) * h.scale, sy = (row() - c.y) * h.scale
    // While nobody touches anything the camera may go to her, and it needs a moment to come back.
    const out = sx < 0 || sx > innerWidth || sy < 0 || sy - 71 * h.scale > innerHeight
    away = h.game()?.eye === 'her' || (away && out)
    m.unseen = out && !away ? m.unseen + 1 : 0
    m.worst = Math.max(m.worst, m.unseen)
    x = w.x; y = row(); requestAnimationFrame(watch)
  }
  watch()
}, [WALK, STAIRS])
const state = (page) => page.evaluate(() => { const { world: w } = window.__house; return { x: w.x, lane: w.lane, mode: w.mode, used: { ...w.used } } })
const ids = SPOTS.map((s) => s.id)
const until = (page, fn, arg, timeout = 25000) => page.waitForFunction(fn, arg, { timeout, polling: 'raf' })

const TITLES = { projects: en.choices.archive, cv: site.name, contact: en.ui.topbar.contactTitle }
/** What the thing has opened is there and has the focus; closes it again. Afterwards the focus is on the thing. */
async function opened(page, name, s, close) {
  if (!s.opens) return
  if (s.opens === 'xray') return until(page, () => document.querySelector('[data-switch=xray]').ariaPressed === String(window.__house.world.xray))
  const box = s.opens === 'robot' ? '.robot-panel' : 'dialog[open]'
  await until(page, (b) => document.querySelector(b)?.contains(document.activeElement), box)
  if (s.opens === 'robot') check(await page.evaluate(() => document.activeElement.dataset.ask === '0'), `${name}: the focus is not on the first request`)
  else {
    const { kind, picture } = pageOf(s)
    if (kind === 'gallery') {
      const src = await page.locator('dialog .album-art img').first().getAttribute('src')
      check(!picture || src.endsWith(picture), `${name}: ${s.label} opened ${src}`)
    } else if (kind === 'seer') check((await page.locator('#seer-title').count()) === 1, `${name}: the Seer has no panel`)
    else {
      const said = await page.locator('dialog .paper-title').first().innerText()
      check(kind === 'case' || kind === 'project' ? s.label.endsWith(said) : said === TITLES[kind], `${name}: ${s.label} opened ${said}`)
    }
    const x = await page.evaluate(() => window.__house.world.x)
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(120); await page.keyboard.up('ArrowLeft')
    check(x === (await page.evaluate(() => window.__house.world.x)), `${name}: he walks behind the dialog`)
  }
  await close(box)
  await page.waitForFunction((b) => !document.querySelector(b), box, { timeout: 5000 })
  check((await page.evaluate(() => document.activeElement?.dataset?.thing)) === s.id, `${name}: the focus did not come back to ${s.id}`)
}
const used = (page, id, before = 0) => until(page, ([i, b]) => (window.__house.world.used[i] ?? 0) > b, [id, before])

async function walked(page, name, looksAway = false) {
  const m = await page.evaluate(() => window.__walk)
  check(!m.out, `${name}: left the house at ${m.out}`)
  // 110 units a second, 50 ms a frame.
  check(m.jump <= 5.6, `${name}: jumped ${m.jump}`)
  check(looksAway || m.worst < 4, `${name}: off screen for ${m.worst} frames`)
  check(page.errors.length === 0, `${name}: ${page.errors}`)
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: page scrolls sideways`)
  return m
}
async function finish(page, name, looksAway = false) {
  const m = await walked(page, name, looksAway)
  await page.context().close()
  console.log('ok', name, Object.keys(m.lanes).join('+'))
}

/** Holds an arrow until he has come to `to`. */
async function press(page, to, right) {
  await page.evaluate((m) => { window.__mark = m }, { to, right })
  await page.keyboard.down(right ? 'ArrowRight' : 'ArrowLeft')
  await page.waitForFunction(([x, r]) => (window.__there ? window.__there() : r ? window.__house.world.x >= x : window.__house.world.x <= x), [to, right], { timeout: 40000, polling: 15 })
  await page.keyboard.up(right ? 'ArrowRight' : 'ArrowLeft')
}
/** By the arrows to `x`, a unit or two past it; where the key was let go late, back again, as a player would. */
async function hold(page, x, tries = 4) {
  const s = await state(page)
  if (Math.abs(s.x - x) < 3) return
  await press(page, s.x < x ? x - 1 : x + 1, s.x < x)
  if (tries > 1) await hold(page, x, tries - 1)
}
/** By the arrows to a step of the stairs, from the nearer end if he is not on them: held until just before it, then he finishes the step himself. */
async function toStep(page, x) {
  if ((await state(page)).lane !== 'stairs') {
    const { lane } = await state(page), end = lane === 'ground' ? STAIRS.foot : STAIRS.top
    await hold(page, end)
    await page.keyboard.press(lane === 'ground' ? 'ArrowUp' : 'ArrowDown')
    await until(page, () => window.__house.world.lane === 'stairs')
  }
  for (let n = 0; n < 12; n++) {
    await until(page, () => window.__house.world.mode === 'stand' || window.__house.world.goal?.lane !== 'stairs')
    const s = await state(page)
    if (s.mode === 'stand' && Math.abs(s.x - x) < 0.01) return
    await press(page, s.x > x ? x + 5 : x - 5, s.x < x)
    await until(page, () => window.__house.world.mode === 'stand')
  }
  check(false, `he cannot stop on the step at ${x}`)
}
const arrived = (page, lane) => until(page, (l) => window.__house.world.lane === l && !window.__house.world.goal, lane)
async function stairsByKeys(page, to) {
  await hold(page, to === 'upper' ? STAIRS.foot : STAIRS.top)
  await page.keyboard.press(to === 'upper' ? 'ArrowUp' : 's')
  await arrived(page, to)
}
async function goByKeys(page, { x, lane }) {
  if (lane === 'stairs') return toStep(page, x)
  const s = await state(page)
  if (s.lane === 'stairs') { await page.keyboard.press(lane === 'upper' ? 'ArrowUp' : 'ArrowDown'); await arrived(page, lane) }
  else if (s.lane !== lane) await stairsByKeys(page, lane)
  await hold(page, x)
}

/** Every room in turn, a change of mind on the stairs, and every thing used with Enter. */
async function byKeys(size, extra, name, part, fast = true) {
  const page = await open(size, extra, fast)
  if (WAY[part]) {
    for (const id of WAY[part]) await goByKeys(page, middle(id))
    if (part === 'far') return finish(page, `keys ${name} ${part}`)
    await hold(page, STAIRS.foot)
    await page.keyboard.press('w')
    await until(page, (y) => window.__house.row() < y, top('ground') + 100)
    await page.keyboard.press('ArrowDown')
    await arrived(page, 'ground')
    check((await state(page)).x === STAIRS.foot, `${name}: did not come back down`)
  } else {
    for (const s of SPOTS.filter((q) => !q.go && THINGS[part].includes(q.room))) {
      await goByKeys(page, { x: s.at, lane: s.lane })
      await until(page, (id) => document.querySelector('.house').dataset.near === id, s.id, 2000).catch(() => { throw Error(`${name}: ${s.id} is not in reach`) })
      const before = (await state(page)).used[s.id]
      await page.keyboard.press(s.id.endsWith('lamp') ? 'Space' : 'Enter')
      await used(page, s.id, before)
      await opened(page, `${name} keys`, s, () => page.keyboard.press('Escape'))
    }
    if (part === 'hall') {
      await goByKeys(page, { x: STAIRS.foot, lane: 'ground' }); await page.keyboard.press('Enter'); await arrived(page, 'upper')
      await page.keyboard.press('Enter'); await arrived(page, 'ground')
    }
  }
  await finish(page, `keys ${name} ${part}`)
}

/** Taps wherever a finger really can: on the thing if it is on screen, else on the floor towards it. */
async function byTap(size, extra, name, part) {
  const page = await open(size, extra)
  const tap = (x, y) => (size[3] ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  const still = () => until(page, () => { const w = window.__house.world; return !w.goal && w.mode !== 'walk' && w.mode !== 'run' })
  /** Any point of the thing that nothing else covers, and with the camera at rest. */
  const find = async (id) => {
    await page.evaluate(() => new Promise((done) => { let c = window.__house.cam(), n = 0; const go = () => { const d = window.__house.cam(); n = Math.hypot(d.x - c.x, d.y - c.y) < 0.02 ? n + 1 : 0; c = d; n > 4 ? done() : requestAnimationFrame(go) }; go() }))
    return page.evaluate((i) => {
      const r = document.querySelector(`[data-thing=${i}]`).getBoundingClientRect()
      for (const fy of [0.5, 0.25, 0.75, 0.9]) for (const fx of [0.5, 0.25, 0.75, 0.1, 0.9]) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy
        if (x > 4 && x < innerWidth - 4 && y > 4 && y < innerHeight - 4 && document.elementFromPoint(x, y)?.dataset?.thing === i) return { x, y, small: Math.min(r.width, r.height) }
      }
      return null
    }, id)
  }
  /** Taps the floor strip in front of everything, as near to `x` as the screen reaches, until he is there. */
  const floorTo = async (x) => {
    for (let n = 0; n < 24; n++) {
      const s = await state(page)
      if (Math.abs(s.x - x) < 3) return
      await find(ids[0])
      const at = await page.evaluate(([to, row]) => { const h = window.__house, c = h.cam(); return { x: Math.max(16, Math.min(innerWidth - 16, (to - c.x) * h.scale)), y: Math.min(innerHeight - 8, (row - c.y) * h.scale) } }, [x, top(s.lane) + FLOOR + 9])
      await tap(at.x, at.y)
      await still()
      check(Math.abs((await state(page)).x - s.x) > 0.5, `${name}: a tap on the floor towards ${x} did nothing at ${s.x}`)
    }
    check(false, `${name}: cannot tap his way to ${x}`)
  }
  const press = async (id) => {
    const s = SPOTS.find((q) => q.id === id)
    let hit = await find(id)
    // What hangs along the stairs is looked for from the floor below it.
    if (!hit && (await state(page)).lane !== 'stairs') { await floorTo(s.lane === 'stairs' ? s.box[0] + s.box[2] / 2 : s.at); hit = await find(id) }
    check(hit, `${name}: ${id} cannot be brought on screen`)
    check(hit.small >= 43.9, `${name}: ${id} target is ${hit.small}px`)
    await tap(hit.x, hit.y)
  }
  /** To a floor by the stairs' own buttons; down from the middle of them by a tap on the floor below, if that is what he sees. */
  const toLane = async (lane) => {
    const from = (await state(page)).lane, id = lane === 'upper' ? 'upstairs' : 'downstairs'
    if (from === lane || (lane === 'stairs' && from === 'ground')) return
    if (from === 'stairs') {
      const hit = await find(id)
      const at = hit ?? await page.evaluate((row) => { const h = window.__house, c = h.cam(); return { x: innerWidth / 2, y: Math.min(innerHeight - 8, (row - c.y) * h.scale) } }, top('ground') + FLOOR + 9)
      await tap(at.x, at.y)
    } else await press(id)
    await arrived(page, lane === 'stairs' ? 'ground' : lane)
  }
  if (WAY[part]) {
    for (const id of WAY[part]) {
      const to = middle(id)
      await toLane(to.lane)
      await floorTo(to.x)
    }
    if (part === 'far') return finish(page, `tap ${name} ${part}`)
    // Up by the button, then on the stairs a tap on the ground floor: he turns round. Only where that floor is still on
    // screen, so the spot is found in the frame he passes the lower third: he runs, and the picture changes floors soon.
    await press('upstairs')
    await until(page, () => window.__house.world.lane === 'stairs')
    // A finger's width off every thing: a touch screen gives a near miss to the button beside it.
    await page.evaluate(() => { window.__slow = true; window.__clear = (x, y) => ![-24, 0, 24].some((dx) => [-24, 0, 24].some((dy) => document.elementFromPoint(x + dx, y + dy)?.closest('button, a'))) })
    const p = await (await until(page, ([from, row]) => {
      const h = window.__house, c = h.cam()
      if (h.world.lane !== 'stairs' || h.row() >= from) return null
      for (let r = row; r < row + 140; r += 10) for (let x = 20; x < innerWidth - 20; x += 10) { const y = (r - c.y) * h.scale; if (y < innerHeight - 24 && window.__clear(x, y)) return { x, y } }
      return null
    }, [top('ground') + 180, top('ground') + 150])).jsonValue()
    await tap(p.x, p.y)
    await page.evaluate(() => { window.__slow = false })
    await arrived(page, 'ground')
    // From one floor straight to a place on the other, where both can be seen.
    await page.locator('[data-switch=whole]').click()
    await until(page, () => window.__house.whole)
    const map = await page.evaluate(() => window.__house.map)
    check(map === (size[0] < 1440), `${name}: ${map ? '' : 'not '}a map`)
    check((await page.locator('.house-thing').count()) === (map ? 0 : ids.length), `${name}: things on the map`)
    await page.waitForTimeout(400)
    const q = await page.evaluate((row) => { const h = window.__house, c = h.cam(), y = (row - c.y) * h.scale
      let x = innerWidth * 0.8
      while (!window.__clear(x, y)) x += 4
      return { x, y }
    }, FLOOR + 9)
    await tap(q.x, q.y)
    await arrived(page, 'upper')
    if (map) check(!(await page.evaluate(() => window.__house.whole)), `${name}: the near view did not come back`)
  } else for (const s of SPOTS.filter((q) => THINGS[part].includes(q.room))) {
    const { id } = s
    if (s.lane !== (await state(page)).lane) await toLane(s.lane)
    const before = (await state(page)).used[id]
    await press(id)
    if (s.go) await arrived(page, s.go)
    else await used(page, id, before)
    await opened(page, `${name} tap`, s, (box) => page.locator(`${box} :is(.house-close, .album-close)`).click())
  }
  await finish(page, `tap ${name} ${part}`)
}

/** Tab goes room by room, shows each thing on screen, and Enter sends him there, by the stairs if need be. */
async function byTab(size, extra, name) {
  const page = await open(size, extra)
  // One from below and one from above on the stairs, one on each floor: Enter sends him there from wherever he is.
  const enter = ['hall-cbpo', 'now', 'start-2024', ids.at(-1)]
  for (const id of ids) {
    await page.keyboard.press('Tab')
    check((await page.evaluate(() => document.activeElement?.dataset?.thing)) === id, `${name}: Tab missed ${id}`)
    await until(page, (i) => { const r = document.querySelector(`[data-thing=${i}]`).getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 }, id, 3000).catch(() => { throw Error(`${name}: ${id} has focus off screen`) })
    if (!enter.includes(id)) continue
    const s = SPOTS.find((q) => q.id === id)
    await page.keyboard.press('Enter')
    await used(page, id)
    await opened(page, name, s, () => page.keyboard.press('Escape'))
    // While he is still at it the view is his, not that of the thing in focus.
    await until(page, () => window.__house.world.mode === 'stand')
  }
  await finish(page, name, true)
}

/** Z shows the whole house, both ends and both floors, sharp or shrunk smoothly; the scale stays while he walks; Z again gives the near view back. */
async function wholeHouse(size, extra, name) {
  const page = await open(size, extra)
  const near = await page.evaluate(() => window.__house.scale)
  await page.keyboard.press('z')
  await until(page, () => window.__house.whole)
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const see = () => page.evaluate(() => { const h = window.__house, c = h.cam(), g = document.querySelector('canvas'); return { s: h.scale, map: h.map, x: Math.round(c.x), y: Math.round(c.y), w: innerWidth, h: innerHeight, dpr: devicePixelRatio, k: g.width / Math.ceil(innerWidth / h.scale), smooth: getComputedStyle(g).imageRendering === 'auto', on: document.querySelector('[data-switch=whole]').ariaPressed } })
  const v = await see(), px = v.s * v.dpr, whole = Math.abs(px - Math.round(px)) < 1e-6
  check(v.x <= ALL.left && v.x + v.w / v.s >= ALL.right - 1 && v.y <= ALL.top && v.y + v.h / v.s >= ALL.bottom - 1, `${name}: not the whole house, ${JSON.stringify(v)}`)
  const fits = Math.min((v.w * v.dpr) / (ALL.right - ALL.left), (v.h * v.dpr) / (ALL.bottom - ALL.top)), n = Math.floor(fits)
  check(n / fits >= 0.85 ? whole && Math.round(px) === n && v.k === 1 && !v.smooth : Math.abs(px - fits) < 1e-6 && v.k === n + 1 && v.smooth, `${name}: ${px} device pixels per unit, ${JSON.stringify(v)}`)
  check(v.on === 'true', `${name}: the button does not say so`)
  check(v.map === v.s < 0.75 && (await page.locator('.house-thing').count()) === (v.map ? 0 : ids.length) && (!v.map || (await page.locator('.house-numbers').count()) === 0), `${name}: wrong for ${v.map ? 'a map' : 'no map'}`)
  // Out to the garden's far end: he stays on screen, the scale stays as it is.
  await hold(page, WALK.ground.min + 4)
  await page.waitForTimeout(400)
  check((await see()).s === v.s, `${name}: the scale changed`)
  await page.keyboard.press('Z')
  await until(page, (s) => window.__house.scale === s, near)
  await finish(page, `${name}, ${px.toFixed(2)} px a unit${v.map ? ', map' : ''}`)
}

/** The robot's panel: it lies on the screen, its parts in it and none over another; an answer has at least 80 px, and call and result are seen in it. */
async function panelIsWhole(page, size, name) {
  const p = await page.evaluate(() => {
    const at = (e) => { const { left: l, top: t, right: r, bottom: b } = e.getBoundingClientRect(); return { l, t, r, b, what: String(e.className) } }
    const panel = document.querySelector('.robot-panel'), log = panel.querySelector('.robot-log'), last = log.lastElementChild, row = panel.querySelector('.robot-asks')
    return {
      panel: at(panel), log: at(log), row: at(row), parts: [...panel.children].map(at).filter((q) => q.r - q.l > 2 && q.b - q.t > 0), answered: !!last,
      seen: last ? [last.querySelector('p'), last.querySelector('.robot-line > *')].filter(Boolean).map(at) : [],
      asks: [...row.querySelectorAll('button')].map(at), slides: row.scrollWidth > row.clientWidth + 1,
    }
  })
  const inside = (a, b) => a.l >= b.l - 1 && a.r <= b.r + 1 && a.t >= b.t - 1 && a.b <= b.b + 1, high = Math.round(p.log.b - p.log.t)
  check(inside(p.panel, { l: 0, t: 0, r: size[0], b: size[1] }), `${name}: the panel leaves the screen, ${JSON.stringify(p.panel)}`)
  for (const [i, a] of p.parts.entries()) {
    check(inside(a, p.panel), `${name}: ${a.what} leaves the panel, ${JSON.stringify([a, p.panel])}`)
    for (const b of p.parts.slice(i + 1)) check(a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1, `${name}: ${a.what} lies over ${b.what}`)
  }
  check(p.answered ? high >= 80 : high < 2 || high >= 80, `${name}: ${high} px for ${p.answered ? 'the answer' : 'an empty box'}`)
  for (const s of p.seen) check(inside(s, p.log), `${name}: call or result is cut, ${JSON.stringify([s, p.log])}`)
  check(p.asks.every((a) => a.b - a.t >= 43.9), `${name}: a request is lower than a finger`)
  return p
}
/** Every request of the robot: its lines, its result, and the robot and the cabinet in view all the time. */
async function requests(size, extra, name, blue = false) {
  const page = await open(size, extra)
  if (blue) await page.keyboard.press('x')
  const probe = SPOTS.find((s) => s.id === 'probe')
  await hold(page, probe.at)
  await page.keyboard.press('Enter')
  await until(page, () => document.activeElement?.dataset?.ask === '0')
  await page.waitForTimeout(500)
  await panelIsWhole(page, size, `${name}, before the first`)
  for (const [i, { label, then, first }] of REQUESTS.entries()) {
    const n = await page.evaluate(() => window.__house.talk.log.at(-1)?.id ?? 0)
    if (size[3]) await page.locator(`[data-ask="${i}"]`).tap()
    else { await page.locator(`[data-ask="${i}"]`).focus(); await page.keyboard.press('Enter') }
    await page.waitForTimeout(700)
    // Read together, in one frame.
    const seen = await page.evaluate(() => { const q = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom } }; return { robot: q('[data-thing=probe]'), cabinet: q('[data-thing=cabinet]'), panel: q('.robot-panel') } })
    if (first.fn !== 'find_thing') for (const [what, r] of [['robot', seen.robot], ['cabinet', seen.cabinet]])
      check(r.l >= 0 && r.r <= size[0] && r.t >= 56 && r.b <= seen.panel.t + 1, `${name}: ${what} not in view at "${label}", ${JSON.stringify(seen)}`)
    await until(page, ([id]) => { const l = window.__house.talk.log; return !window.__house.talk.busy && l.at(-1)?.id === id }, [n + (then ? 2 : 1)])
    if (first.fn === 'get_cv' || then) {
      await page.waitForSelector('dialog[open]')
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => !document.querySelector('dialog'))
      check(await page.evaluate((k) => document.activeElement?.dataset?.ask === String(k), i), `${name}: the focus did not come back to "${label}"`)
    }
    if (first.fn === 'find_thing') { await until(page, (x) => window.__house.world.x === x && !window.__house.world.goal, SPOTS.find((s) => s.id === 'printer').at); check(await page.locator('.robot-panel').count(), `${name}: the panel closed while he walked for it`) }
    const text = await page.locator('.robot-call').last().innerText()
    const want = { find_projects: ['CBPO'], open_case: ['cbpo-mcp'], list_skills: ['6 skills'], get_cv: ['CV'], contact: ['email', 'GitHub', 'LinkedIn'], find_thing: ['workshop, ground floor'] }[first.fn]
    check(want.every((q) => text.includes(q) || then) && /ms/.test(text), `${name}: "${label}" says ${text}`)
    const log = await page.evaluate(() => { const l = document.querySelector('.robot-log'), r = l.getBoundingClientRect(), c = l.lastElementChild.getBoundingClientRect(); return { newest: c.top >= r.top - 1 && c.top < r.bottom - 10, wide: l.scrollWidth <= l.clientWidth, note: document.querySelector('.robot-note').getBoundingClientRect().bottom <= innerHeight } })
    check(log.newest && log.wide && log.note, `${name}: "${label}" ${JSON.stringify(log)}`)
    const p = await panelIsWhole(page, size, `${name}, "${label}"`), own = p.asks[i]
    // In one row the one just asked is whole, and the edge cuts another, so that one sees there are more.
    if (p.slides) check(own.l >= p.row.l - 1 && own.r <= p.row.r + 1 && p.asks.some((a) => (a.l < p.row.l - 9 && a.r > p.row.l + 9) || (a.l < p.row.r - 9 && a.r > p.row.r + 9)), `${name}: "${label}" does not stand well in its row`)
  }
  await page.locator('[data-ask="0"]').focus()
  for (let i = 0; i < REQUESTS.length; i++) {
    const at = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), row = document.querySelector('.robot-asks').getBoundingClientRect(); return { ask: e.dataset.ask, seen: r.left >= row.left - 1 && r.right <= row.right + 1 } })
    check(at.ask === String(i) && at.seen, `${name}: Tab does not reach request ${i}, ${JSON.stringify(at)}`)
    await page.keyboard.press('Tab')
  }
  // His own next step closes the panel; Escape would have given the focus back.
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => !document.querySelector('.robot-panel'))
  await finish(page, name)
}

/** Every page a dialog can show: no sideways scrolling, every step of a case with its own lines, Back and Next. */
async function pages(size, extra, name) {
  const page = await open(size, extra)
  // The paper slides in for a moment; it is measured at rest.
  const flat = async (what) => check(await page.evaluate(async () => { const d = document.querySelector('dialog'); await new Promise((done) => setTimeout(done, 350)); return d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().right <= innerWidth }), `${name}: ${what} scrolls sideways`)
  // The thing's own button, as a screen reader presses it.
  const press = (id) => page.evaluate((i) => document.querySelector(`[data-thing=${i}]`).click(), id)
  for (const s of SPOTS.filter((q) => pageOf(q)?.kind === 'case')) {
    await press(s.id)
    await page.waitForSelector('dialog[open]')
    const count = page.locator('.house-turn span'), steps = Number((await count.innerText()).split('/')[1]), lines = new Set()
    for (let i = 1; i <= steps; i++) {
      check((await count.innerText()) === `${i} / ${steps}`, `${name}: ${s.id} is not at step ${i}`)
      lines.add(await page.locator('.house-lines .is-on').innerText())
      await flat(`${s.id} ${i}`)
      // By force: the last press is on a button that says it is disabled.
      await page.locator('.house-turn .btn-next').click({ force: true })
    }
    check(lines.size === steps, `${name}: ${s.id} has ${lines.size} texts for ${steps} steps`)
    check((await count.innerText()) === `${steps} / ${steps}`, `${name}: ${s.id} goes on after the last step`)
    await page.locator('.house-turn .btn').first().click()
    check((await count.innerText()) === `${steps - 1} / ${steps}`, `${name}: ${s.id} does not go back`)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('dialog'))
  }
  await press('laptop')
  await page.waitForSelector('dialog[open]')
  const links = page.locator('.house-projects button')
  for (let i = 0; i < (await links.count()); i++) {
    const title = await links.nth(i).innerText()
    await links.nth(i).click()
    check((await page.locator('dialog .paper-title').innerText()) === title, `${name}: ${title} did not open`)
    await flat(title)
    await page.locator('.house-dialog-bar .btn').first().click()
  }
  await flat('the list')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('dialog'))
  await press('seer')
  await page.waitForSelector('dialog[open]')
  await flat('the Seer')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('dialog'))
  // What other rooms may open: lent to the laptop for this page only.
  for (const [opens, picture, sel, want] of [['suzu', undefined, 'dialog .detail-list', 'CONTRIBUTIONS'], ['case:suzu', undefined, 'dialog .paper-title', 'live on Supabase'], ['cv', undefined, 'dialog .nav-cv', 'Download CV (PDF)'], ['contact', undefined, 'dialog .contact-links', 'LinkedIn'], ['gallery', 'gallery/04-fractured-world.webp', 'dialog .album-number', '03 / ']]) {
    await page.evaluate(([o, p]) => Object.assign(window.__house.spot('laptop'), { opens: o, picture: p }), [opens, picture])
    await press('laptop')
    await page.waitForSelector(sel)
    check((await page.locator(sel).innerText()).includes(want), `${name}: ${opens} does not show ${want}`)
    await flat(opens)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('dialog'))
    check((await page.evaluate(() => document.activeElement?.dataset?.thing)) === 'laptop', `${name}: the focus did not come back from ${opens}`)
  }
  await finish(page, name)
}

/** X-ray by its button, the key and the pylon; the numbers on screen and apart, wherever he stands in the workshop. */
async function xray(size, extra, name) {
  const page = await open(size, extra)
  const is = async (on, by) => {
    await until(page, (v) => window.__house.world.xray === v && document.querySelector('[data-switch=xray]').ariaPressed === String(v) && getComputedStyle(document.querySelector('.house-xray')).clipPath === (v ? 'inset(0px)' : 'inset(0px 100% 0px 0px)'), on, 4000).catch(() => { throw Error(`${name}: X-ray not ${on ? 'on' : 'off'} by ${by}`) })
  }
  await page.locator('[data-switch=xray]').click(); await is(true, 'button')
  await page.keyboard.press('x'); await is(false, 'key')
  await page.keyboard.press('X'); await is(true, 'key')
  const { x: room } = place('workshop')
  await page.waitForTimeout(700)
  const seen = new Set()
  for (const x of [20, 74, 141, 200, 260, 338, 396, 440]) {
    await hold(page, room + x)
    await page.waitForTimeout(400)
    const boxes = await page.evaluate(() => [...document.querySelectorAll('.house-numbers p')].filter((p) => getComputedStyle(p).visibility === 'visible').map((p) => { const r = p.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, text: p.innerText } }))
    for (const [i, a] of boxes.entries()) {
      seen.add(a.text.split(' ')[0].replace(/\d/, 'n')).add(a.text)
      check(a.l >= 0 && a.r <= size[0] && a.t >= 0 && a.b <= size[1], `${name}: "${a.text}" leaves the screen at ${x}`)
      for (const b of boxes.slice(i + 1)) check(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `${name}: "${a.text}" lies over "${b.text}" at ${x}`)
    }
  }
  check(['no call yet', 'no drawing yet', 'build', 'n', 'page'].every((w) => seen.has(w)), `${name}: saw only ${[...seen]}`)
  await hold(page, SPOTS.find((s) => s.id === 'pylon').at)
  await page.keyboard.press('Enter'); await is(false, 'pylon')
  await finish(page, name)
}

// ---- the small game: whole rounds, from the page's own buttons and keys
const game = (page) => page.evaluate(() => { const g = window.__house.game(), { guest } = window.__house.world; return { phase: g.phase, place: g.place, found: g.found, now: g.now, marches: g.march !== null, row: g.row.length, notes: g.notes, guest: guest && { at: guest.at, lane: guest.lane, say: guest.say, label: guest.label, heard: guest.heard } } })
const phase = (page, ...names) => until(page, (n) => n.includes(window.__house.game().phase), names, 40000)
/** Every frame: no box of the odds over another box, off the screen or while she does not hide, and her button where she is, large enough for a finger. */
const watchGame = (page) => page.evaluate(() => {
  // React writes a label one frame after the picture: only what lasts for three frames of the screen is wrong.
  const frame = window.__raf ?? requestAnimationFrame
  const m = window.__play = { bad: null, boxes: 0 }
  let now = null, lasts = 0
  const rect = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, text: e.innerText } }
  const look = () => {
    now = null
    const { world: w, scale, cam } = window.__house, b = document.querySelector('[data-thing=sparkle]')
    if (b && w.guest) {
      const r = b.getBoundingClientRect(), [x, y, bw, bh] = w.guest.box, c = cam()
      if (Math.min(r.width, r.height) < 43.9) now = `her button is ${r.width} x ${r.height}`
      if (Math.abs(r.left + r.width / 2 - (x + bw / 2 - Math.round(c.x)) * scale) > 1.5 || Math.abs(r.top + r.height / 2 - (y + bh / 2 - Math.round(c.y)) * scale) > 1.5) now = `her button is not where she is, ${w.guest.label}`
    }
    const sign = document.querySelector('.house-label'), words = document.querySelector('.house-line:not(.is-quiet)')
    if (sign && words && getComputedStyle(sign).visibility === 'visible') { const o = rect(sign), q = rect(words); if (o.r > q.l && q.r > o.l && o.b > q.t && q.b > o.t) now = `"${o.text}" lies under "${q.text}"` }
    if (window.__house.game()?.phase !== 'hidden' && document.querySelector('.house-odds p')) now = 'odds while she does not hide'
    if (w.xray) {
      // The Seer's bubble is in his dialog, which covers all of these.
      const seen = [...document.querySelectorAll('.house-odds p, .house-numbers p, .house-label, .house-line:not(.is-quiet, .seer-says)')].filter((p) => getComputedStyle(p).visibility === 'visible').map((p) => ({ ...rect(p), odds: !!p.closest('.house-odds') }))
      for (const a of seen.filter((q) => q.odds)) {
        m.boxes++
        if (a.l < 0 || a.t < 0 || a.r > innerWidth || a.b > innerHeight) now = `"${a.text}" leaves the screen`
        for (const o of seen) if (o !== a && a.r > o.l && o.r > a.l && a.b > o.t && o.b > a.t) now = `"${a.text}" lies over "${o.text}"`
      }
    }
    lasts = now ? lasts + 1 : 0
    if (lasts >= 3) m.bad ??= now
    frame(look)
  }
  frame(look)
})
/** Where a finger can press the button, or null. */
const free = (page, id) => page.evaluate((i) => {
  const r = document.querySelector(`[data-thing=${i}]`)?.getBoundingClientRect()
  if (r) for (const fy of [0.5, 0.2, 0.8]) for (const fx of [0.5, 0.2, 0.8]) {
    const x = r.left + r.width * fx, y = r.top + r.height * fy
    if (x > 4 && x < innerWidth - 4 && y > 4 && y < innerHeight - 4 && document.elementFromPoint(x, y)?.dataset?.thing === i) return { x, y }
  }
  return null
}, id)
/** Finds her where she is, as a player would. She may move on meanwhile; then after her again. */
async function catchHer(page, size, how, name) {
  const { found } = await game(page), done = async () => (await game(page)).found > found
  const tap = (p) => (size[3] ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y))
  for (let tries = 0; !(await done()); tries++) {
    check(tries < 60, `${name}: cannot catch her, ${JSON.stringify(await game(page))}`)
    await phase(page, 'hidden')
    const { place: at, guest: g } = await game(page), s = await state(page)
    if (!g) continue
    if (how === 'keys') {
      if (at === 'double') {
        if (s.lane !== 'upper') await stairsByKeys(page, 'upper')
        const key = await page.evaluate(() => (window.__house.game().twin.x > window.__house.world.x ? 'ArrowRight' : 'ArrowLeft'))
        await page.keyboard.down(key); await until(page, (n) => window.__house.game().found > n, found); await page.keyboard.up(key)
        continue
      }
      await goByKeys(page, { x: g.at, lane: g.lane })
      if ((await game(page)).place !== at) continue
      check((await page.evaluate(() => document.querySelector('.house').dataset.near)) === 'sparkle', `${name}: she is not in reach at ${at}`)
      await page.keyboard.press('Enter')
    } else {
      const p = await free(page, 'sparkle')
      if (p) await tap(p)
      else if (s.lane !== g.lane) { const q = await free(page, g.lane === 'upper' ? 'upstairs' : 'downstairs'); if (q) { await tap(q); await arrived(page, g.lane) } else await step(g.lane === 'upper' ? STAIRS.foot : STAIRS.top) } else await step(g.at)
    }
    async function step(x) {
      const p = await page.evaluate(([to, row]) => { const h = window.__house, c = h.cam(); return { x: Math.max(16, Math.min(innerWidth - 16, (to - c.x) * h.scale)), y: Math.min(innerHeight - 8, (row - c.y) * h.scale) } }, [x, top(s.lane) + FLOOR + 9])
      await tap(p)
    }
    await until(page, (n) => window.__house.game().found > n || document.querySelector('dialog[open]') || (!window.__house.world.goal && window.__house.world.mode === 'stand'), found)
    // She left in the moment of the tap, and it opened what stands behind her.
    if (await page.locator('dialog[open]').count()) { await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog')) }
    await page.waitForTimeout(60)
  }
  await until(page, () => document.querySelector('.house-line').textContent)
  return page.locator('.house-line').innerText()
}
/** What has been watched so far is right; then the page anew. */
async function again(page, name) {
  const m = await page.evaluate(() => window.__play)
  check(!m.bad, `${name}: ${m.bad}`)
  await walked(page, name)
  await page.reload()
  await page.waitForFunction(() => window.__house?.game?.() != null)
  await watchWalk(page); await watchGame(page)
}
/** One whole round, with a page opened in the middle, an X-ray while she hides and a reload; then what stays for a later visit. */
async function play(size, extra, how, name, seed) {
  const page = await open(size, extra, true, seed)
  await watchGame(page)
  const begin = async () => { await page.keyboard.down('ArrowRight'); await until(page, () => window.__house.game().phase !== 'before'); await page.keyboard.up('ArrowRight') }
  await begin()
  // A page opened during the theft: everything waits, and goes on where it was.
  await page.evaluate(() => { window.__house.world.open = 'laptop' })
  await page.waitForSelector('dialog[open]')
  const before = await game(page); await page.waitForTimeout(500); const after = await game(page)
  check(before.now === after.now && before.phase === after.phase && before.phase !== 'before', `${name}: the game went on behind the page, ${before.phase} ${after.phase}`)
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog'))
  await phase(page, 'hidden')
  // The odds while she hides, and none on the map or once she is found.
  await page.keyboard.press('x'); await page.waitForTimeout(300)
  const texts = await page.locator('.house-odds p').allTextContents()
  check(texts.length === 9 && texts.every((t) => /^Sparkle\? \d+%$/.test(t)) && Math.abs(texts.reduce((s, t) => s + parseInt(t.split(' ')[1]), 0) - 100) <= 4, `${name}: ${texts}`)
  if (size[0] < 1440) { await page.keyboard.press('z'); await page.waitForTimeout(200); check((await page.locator('.house-odds').count()) === 0, `${name}: odds on the map`); await page.keyboard.press('z') }
  const said = [await catchHer(page, size, how, name)]
  // The page above was opened from afar, so the camera looked at the laptop meanwhile and not at him.
  await page.evaluate(() => { Object.assign(window.__walk, { unseen: 0, worst: 0 }) })
  await page.keyboard.press('x')
  said.push(await catchHer(page, size, how, name))
  // A reload in the middle: a round from the beginning, but she remembers.
  await again(page, name)
  const g = await game(page)
  check(g.found === 0 && g.notes.searches === 2 && !g.notes.painted, `${name}: after a reload ${JSON.stringify(g)}`)
  await begin(); await phase(page, 'hidden')
  // From here on X-ray all the way, so that every box is seen beside every other.
  if (how === 'keys') await page.keyboard.press('x')
  for (let i = 0; i < 5; i++) { said.push(await catchHer(page, size, how, name)); check((await game(page)).found === i + 1, `${name}: found ${i + 1}`) }
  check(said.every((t) => t.length > 5) && said.at(-1) === 'I do your walk better.', `${name}: she said ${said}`)
  await phase(page, 'home')
  // From another room to the Seer: he only brings the pots, and nothing opens over the painting.
  const seer = SPOTS.find((s) => s.id === 'seer'), called = () => page.evaluate(() => document.querySelector('[data-thing=seer]').ariaLabel)
  check((await game(page)).row > 0 && (await state(page)).lane === 'upper', `${name}: no pots behind him upstairs, ${JSON.stringify(await game(page))}`)
  const paint = await called()
  if (how === 'keys') {
    for (let i = 0; i <= ids.length && (await page.evaluate(() => document.activeElement?.dataset?.thing)) !== 'seer'; i++) await page.keyboard.press('Tab')
    await page.waitForTimeout(100)
    const sign = await page.locator('.house-label').textContent()
    check(sign.startsWith('Grey Seer: Give the paint back'), `${name}: the Seer's label is ${sign}`)
    await page.keyboard.press('Enter')
    // With Tab the camera looked at the things; from here on it is with him.
    await page.waitForTimeout(300); await page.evaluate(() => { Object.assign(window.__walk, { unseen: 0, worst: 0 }) })
  } else await page.evaluate(() => document.querySelector('[data-thing=seer]').click())
  await until(page, () => document.querySelector('dialog[open]') || window.__house.game().march !== null, null, 40000)
  await until(page, () => document.querySelector('dialog[open]') || (!window.__house.world.goal && window.__house.world.mode === 'stand'))
  await page.waitForTimeout(800)
  const { x } = await state(page), g5 = await game(page)
  check((await page.locator('dialog').count()) === 0 && g5.marches && g5.notes.painted && Math.abs(x - seer.at) < 3, `${name}: sent to the Seer with the pots, ${await page.locator('dialog').count()} pages open, he is at ${x}, ${JSON.stringify(g5)}`)
  check(paint === 'Grey Seer: Give the paint back, workshop' && (await called()) === 'Grey Seer: Draw for him, workshop', `${name}: the Seer is called ${paint}, then ${await called()}`)
  // Now he opens his panel, and the game waits behind it.
  await page.keyboard.press('Enter')
  await page.waitForSelector('dialog[open] #seer-title')
  const held = await game(page); await page.waitForTimeout(400)
  check((await game(page)).now === held.now, `${name}: the game went on behind the Seer's panel`)
  await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog'))
  await hold(page, STAIRS.foot + 20)
  check((await game(page)).row === 5, `${name}: ${JSON.stringify(await game(page))}`)
  // A later visit: painted figures, she sits at home, and nothing begins until she is used.
  await again(page, name)
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(900); await page.keyboard.up('ArrowRight')
  const later = await game(page)
  check(later.phase === 'home' && later.notes.painted && later.notes.searches === 6 && later.guest.label === 'Sparkle', `${name}: later ${JSON.stringify(later)}`)
  await page.evaluate(() => document.querySelector('[data-thing=sparkle]').click())
  await until(page, () => ['run', 'edge'].includes(window.__house.game().phase), null, 40000)
  check(/^(You look in the .+ first\. (Every time|I noticed)\.|Count to twenty\. Slowly\.)$/.test(await page.locator('.house-line').innerText()), `${name}: ${await page.locator('.house-line').innerText()}`)
  const m = await page.evaluate(() => window.__play)
  check(!m.bad, `${name}: ${m.bad}`)
  await finish(page, name)
}
/** Her button for the keyboard and for a screen reader: last in the Tab order, named with what gives her away, and the focus is not lost when she leaves. */
async function herButton(size, extra, name) {
  const page = await open(size, extra, true, 1)
  await page.keyboard.down('ArrowRight'); await until(page, () => window.__house.game().phase !== 'before'); await page.keyboard.up('ArrowRight')
  await phase(page, 'hidden')
  const { guest } = await game(page)
  for (let i = 0; i <= ids.length; i++) await page.keyboard.press('Tab')
  const on = await page.evaluate(() => { const e = document.activeElement; return { id: e.dataset.thing, name: e.ariaLabel, ring: getComputedStyle(e).outlineStyle } })
  check(on.id === 'sparkle' && on.name.startsWith(`${guest.label} ${guest.heard}, `) && on.ring === 'solid', `${name}: ${JSON.stringify(on)}`)
  await page.keyboard.press('Enter')
  await phase(page, 'caught')
  await until(page, () => !document.querySelector('[data-thing=sparkle]'))
  check(await page.evaluate(() => document.activeElement.className === 'house-things'), `${name}: the focus is lost`)
  check((await page.locator('[role=status].house-line').innerText()) === guest.say, `${name}: her line is not read out`)
  // Enter there means the thing before him, and Tab goes on with the first thing.
  await page.keyboard.press('Tab')
  check((await page.evaluate(() => document.activeElement.dataset.thing)) === ids[0], `${name}: Tab does not go on`)
  await finish(page, name, true)
}
/** Without the lamp everything of the game in that room is a step darker, and only there. */
async function dark(size, extra, name) {
  // At the real pace: on the fast clock nothing is painted.
  const page = await open(size, extra, false, 1)
  await page.keyboard.down('ArrowRight'); await until(page, () => window.__house.game().phase !== 'before'); await page.keyboard.up('ArrowRight')
  await phase(page, 'hidden')
  await page.evaluate(() => { const g = window.__house.game(); g.place = 'parcel' })
  const { x: room } = place('workshop')
  await hold(page, room + 94); await page.waitForTimeout(500)
  // The middle of the box she sits in.
  const colour = () => page.evaluate(([x, y]) => { const c = window.__house.cam(); return [...document.querySelector('.house > canvas').getContext('2d').getImageData(x - Math.round(c.x), y - Math.round(c.y), 1, 1).data].slice(0, 3) }, [room + 40, STOREY + 163])
  const light = await colour()
  await page.evaluate(() => { window.__house.world.used.lamp = 1 }); await page.waitForTimeout(200)
  const shade = await colour()
  check(light.every((v, i) => shade[i] < v && shade[i] > v * 0.4), `${name}: ${light} became ${shade}`)
  await finish(page, name, true)
}
/** The theft is seen: by one who touches nothing on every screen, and by one who sets off at once where the screen shows the shelf. */
async function start(size, how, name) {
  const page = await open(size, {}, true, 1), wide = size[0] >= 1440
  const look = () => page.evaluate(() => { const h = window.__house, c = h.cam(); return { from: c.x, to: c.x + innerWidth / h.scale, eye: h.game().eye, x: h.world.x, hint: !document.querySelector('.house-hint').classList.contains('is-gone') } })
  if (how === 'left') await page.keyboard.down('ArrowLeft')
  await until(page, () => window.__house.game().pots.some((p) => p.where === 'head'), null)
  const s = await look(), shelf = place('workshop').x + 382
  check(s.from <= shelf && s.to >= shelf + 61 && s.eye === (how === 'left' ? 'held' : wide ? null : 'her'), `${name}: the theft is off the screen, ${JSON.stringify(s)}`)
  if (how === 'left') await page.keyboard.up('ArrowLeft')
  await phase(page, 'hidden')
  await until(page, () => { const h = window.__house, at = (h.world.x - h.cam().x) * h.scale; return h.game().eye === null && at > 0 && at < innerWidth }, null, 3000)
  check(how === 'left' || (await look()).hint, `${name}: the hint is gone`)
  await finish(page, name)
}
/** If the game breaks, only the game is gone: he walks on, and things open. */
async function broken(size, extra, name) {
  const page = await open(size, extra, true, 1)
  await page.evaluate(() => { window.__house.game().pots.length = 0 })
  await page.keyboard.down('ArrowRight'); await until(page, () => !window.__house.game()); await page.keyboard.up('ArrowRight')
  const s = SPOTS.find((q) => q.id === 'laptop')
  await goByKeys(page, { x: s.at, lane: s.lane })
  await page.keyboard.press('Enter')
  await opened(page, name, s, () => page.keyboard.press('Escape'))
  check((await page.locator('[data-thing=sparkle]').count()) === 0, `${name}: her button is still there`)
  await finish(page, name)
}

/** One drawing on the sheet, in units of 0 to 255, by mouse or by finger. */
async function drawIt(page, touch, strokes, pause = 8) {
  const cdp = await page.context().newCDPSession(page), b = await page.locator('.seer-sheet').boundingBox(), k = (Math.min(b.width, b.height) * 0.84) / 255
  const send = (kind, p) => touch ? cdp.send('Input.dispatchTouchEvent', { type: ['touchStart', 'touchMove', 'touchEnd'][kind], touchPoints: kind === 2 ? [] : [p] })
    : cdp.send('Input.dispatchMouseEvent', { type: ['mousePressed', 'mouseMoved', 'mouseReleased'][kind], ...p, button: 'left', buttons: kind === 2 ? 0 : 1, clickCount: 1 })
  for (const s of strokes) {
    let p
    for (let i = 0; i < s.length; i += 2) { p = { x: b.x + b.width / 2 + (s[i] - 127.5) * k, y: b.y + b.height / 2 + (s[i + 1] - 127.5) * k }; await send(i ? 1 : 0, p); await page.waitForTimeout(pause) }
    await send(2, p)
  }
}
const DRAWINGS = JSON.parse(readFileSync(new URL('./house/seer/page-200.json', import.meta.url), 'utf8'))
/** What stands in the Seer's panel, and whether it is all on the screen without scrolling: the words while the sheet is empty, the bars after the first guess. Returns where the buttons are. */
async function seerIsWhole(page, name, empty) {
  const p = await page.evaluate((e) => {
    const at = (s) => { const { left: l, top: t, right: r, bottom: b } = document.querySelector(s).getBoundingClientRect(); return { l, t, r, b } }, d = document.querySelector('.seer-dialog')
    const parts = ['#seer-title', '.seer-picture', '.seer-sheet', '.seer-says', '.seer-do button:first-child', '.seer-do button:last-child', ...(e ? ['.seer-ask p', '.seer-words'] : ['.seer-bars'])].map((s) => [s, at(s)])
    return { parts, box: at('.seer-dialog'), top: d.scrollTop, bars: getComputedStyle(document.querySelector('.seer-bars')).visibility, w: innerWidth, h: innerHeight }
  }, empty)
  const over = (a, b) => a.r > b.l + 1 && b.r > a.l + 1 && a.b > b.t + 1 && b.b > a.t + 1, all = Object.fromEntries(p.parts)
  check(p.top === 0 && p.bars === (empty ? 'hidden' : 'visible'), `${name}: scrolled to ${p.top}, the bars are ${p.bars}`)
  for (const [s, r] of p.parts) check(r.l >= Math.max(0, p.box.l) - 1 && r.r <= Math.min(p.w, p.box.r) + 1 && r.t >= Math.max(0, p.box.t) - 1 && r.b <= Math.min(p.h, p.box.b) + 1, `${name}: ${s} is not on the screen, ${JSON.stringify([r, p.box])}`)
  for (const [i, [s, a]] of p.parts.entries()) for (const [z, b] of p.parts.slice(i + 1)) if (![s, z].includes('.seer-picture')) check(!over(a, b), `${name}: ${s} lies over ${z}`)
  const sheet = all['.seer-sheet'].r - all['.seer-sheet'].l
  check(sheet >= 143.9, `${name}: the sheet is ${sheet} px wide`)
  return JSON.stringify([all['.seer-do button:first-child'], all['.seer-do button:last-child']])
}
/** One page through the sizes phones have, upright and sideways: empty, with a guess, and empty again. */
async function seerSizes(name) {
  const page = await open([390, 664, 3, true], {}, false)
  await page.evaluate(() => { window.__house.world.open = 'seer' }); await page.waitForSelector('dialog[open] .seer-sheet')
  for (const [width, height] of [[390, 664], [375, 667], [375, 548], [360, 612], [430, 740], [390, 844], [750, 340], [667, 320], [844, 390]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(250)
    const at = `${name}, ${width} x ${height}`, before = await seerIsWhole(page, at, true)
    await drawIt(page, true, DRAWINGS.find((d) => d.word === 'mouse').strokes, 0)
    await until(page, () => document.querySelector('.seer-dialog [role=status]').textContent !== '')
    check((await seerIsWhole(page, `${at}, drawn on`, false)) === before, `${at}: the buttons have moved`)
    await page.evaluate(() => document.querySelector('.seer-do button').click())
    await until(page, () => document.querySelector('.seer-says').textContent.startsWith('If it smears') && document.querySelector('.seer-dialog [role=status]').textContent === '')
  }
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('dialog'))
  await finish(page, name, true)
}
/** The Seer's panel at the real pace: loaded only now, drawn on, cleared, drawn for the visitor; then his box in the X-ray beside those of the game. */
async function seer(size, extra, how, name) {
  const page = await open(size, extra, false, 1), touch = size[3]
  await watchGame(page)
  const loaded = () => page.evaluate(() => performance.getEntriesByType('resource').some((e) => e.name.includes('SeerPanel')))
  const box = () => page.evaluate(() => { const p = [...document.querySelectorAll('.house-numbers p')].find((q) => q.textContent.includes('drawing')); return getComputedStyle(p).visibility === 'visible' ? p.textContent : null })
  const ink = () => page.evaluate(() => { const c = document.querySelector('.seer-sheet'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] === 0x3a && d[i + 1] === 0x3f; return n })
  const press = async (label) => {
    if (how === 'keys') {
      const on = () => page.evaluate(() => document.activeElement.textContent)
      for (let i = 0; i < 6 && (await on()) !== label; i++) await page.keyboard.press('Tab')
      check((await on()) === label, `${name}: Tab does not reach ${label}`)
      await page.keyboard.press('Enter')
    }
    else { const b = page.getByText(label, { exact: true }); await (touch ? b.tap() : b.click()) }
  }
  const { at } = SPOTS.find((s) => s.id === 'seer')
  // The theft first: afterwards the camera is with him, and the odds are there.
  await page.keyboard.down('ArrowRight'); await until(page, () => window.__house.game().phase !== 'before'); await page.keyboard.up('ArrowRight')
  await phase(page, 'hidden')
  await hold(page, at)
  await page.keyboard.press('x'); await page.waitForTimeout(600)
  check((await box()) === 'no drawing yet', `${name}: the X-ray says ${await box()}`)
  check(!(await loaded()), `${name}: the network is loaded before anyone asks for it`)
  if (how === 'keys') await page.keyboard.press('Enter')
  else { const p = await free(page, 'seer'); check(p, `${name}: he cannot be pressed`); await (touch ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y)) }
  await page.waitForSelector('dialog[open] .seer-sheet')
  check(url.startsWith('file:') || (await loaded()), `${name}: the network did not come by itself`)
  await page.waitForTimeout(400)
  const says = () => page.locator('.seer-says').textContent(), heard = () => page.locator('.seer-dialog [role=status]').textContent()
  check((await says()) === 'If it smears, the brush betrayed me.' && (await ink()) === 0, `${name}: he begins with ${await says()}`)
  const buttons = await seerIsWhole(page, name, true)
  // The longest word makes the longest box.
  const { word, strokes } = DRAWINGS.find((d) => d.word === 'eyeglasses')
  await drawIt(page, touch, strokes)
  await until(page, (w) => document.querySelector('.seer-dialog [role=status]').textContent.startsWith(`${w} `), word)
  check(/^eyeglasses \d\d%$/.test(await heard()) && (await says()).startsWith('Eyeglasses.') && (await ink()) > 60, `${name}: ${await heard()}, ${await says()}`)
  check(await page.evaluate(() => scrollY === 0 && document.querySelector('dialog').scrollTop === 0), `${name}: the page scrolled under the hand`)
  const guess = await heard()
  check((await seerIsWhole(page, `${name}, drawn on`, false)) === buttons, `${name}: the buttons have moved`)
  await press('Clear the sheet')
  await until(page, () => document.querySelector('.seer-says').textContent.startsWith('If it smears'))
  check((await ink()) === 0, `${name}: the sheet is not clean`)
  if (how !== 'keys') {
    // Closed now: the last guess stays though the sheet is clean.
    const close = page.locator('.seer-dialog .house-close'); await (touch ? close.tap() : close.click())
  } else {
    await press('Draw one for me')
    await page.waitForTimeout(600); const half = await ink(); await page.waitForTimeout(2000)
    check(half > 0 && (extra.reducedMotion ? half === (await ink()) : half < (await ink())), `${name}: he draws ${half}, then ${await ink()}`)
    await until(page, () => / \d+%$/.test(document.querySelector('.seer-dialog [role=status]').textContent))
    await press('Clear the sheet')
    await drawIt(page, touch, strokes)
    await until(page, (w) => document.querySelector('.seer-dialog [role=status]').textContent.startsWith(`${w} `), word)
    await page.keyboard.press('Escape')
  }
  await page.waitForFunction(() => !document.querySelector('dialog'))
  check((await page.evaluate(() => document.activeElement?.dataset?.thing)) === 'seer', `${name}: the focus did not come back to him`)
  await page.waitForTimeout(100)
  check((await box()) === `last drawing: ${guess}`, `${name}: the X-ray says ${await box()} after ${guess}`)
  // His box with the game's two in this room, wherever he stands; watchGame looks at every frame.
  const together = new Set()
  for (const x of [440, 338, 260, 200, 120, 60, 20]) {
    await hold(page, place('workshop').x + x); await page.waitForTimeout(500)
    const odds = await page.evaluate(() => [...document.querySelectorAll('.house-odds p')].filter((p) => getComputedStyle(p).visibility === 'visible').length)
    if (await box()) together.add(odds)
  }
  const m = await page.evaluate(() => window.__play)
  check(!m.bad, `${name}: ${m.bad}`)
  check(Math.max(...together) >= (size[0] < 1440 ? 1 : 2), `${name}: his box was never seen with those of the game, ${[...together]}`)
  await finish(page, name, true)
}

/** Without a connection his panel does not open, and the house goes on. */
async function noSeer(size, name) {
  const page = await open(size, {}), { at } = SPOTS.find((s) => s.id === 'seer')
  await page.route(/SeerPanel/, (r) => r.abort())
  await hold(page, at); await page.keyboard.press('Enter'); await used(page, 'seer')
  await page.waitForTimeout(800)
  check((await page.locator('dialog').count()) === 0, `${name}: something opened`)
  await hold(page, place('workshop').x + 318)
  const s = SPOTS.find((q) => q.id === 'laptop'); await page.keyboard.press('Enter'); await opened(page, name, s, () => page.keyboard.press('Escape'))
  await finish(page, name)
}

/** Between them: every room by keys and by tap, both ways through the hall and over the stairs. */
const WAY = { far: ['study', 'garden', 'gallery'], near: ['library', 'landing', 'workshop'] }
/** Every thing, a few rooms at a time. */
const THINGS = { garden: ['garden'], study: ['study'], hall: ['hall'], workshop: ['workshop'], upstairs: ['gallery', 'landing'], library: ['library'] }
const calm = { reducedMotion: 'reduce' }
const ONLY = process.argv[3] ?? ''
const jobs = [
  ['keys 1440 real pace near', () => byKeys(SIZES[0], {}, '1440 real pace', 'near', false)],
  ...SIZES.flatMap((s) => [{}, calm].flatMap((e) => [...Object.keys(WAY), ...Object.keys(THINGS)].flatMap((part) => [['keys', byKeys], ['tap', byTap]].map(([how, go]) => { const n = `${s[0]}${e === calm ? ' reduced motion' : ''}`; return [`${how} ${n} ${part}`, () => go(s, e, n, part)] })))),
  ...[SIZES[0], [1920, 1080, 1, false], [1440, 900, 2, false], ...SIZES.slice(1), [750, 340, 3, true]].map((s) => { const n = `whole house ${s[0]}@${s[2]}`; return [n, () => wholeHouse(s, {}, n)] }),
  ...SIZES.flatMap((s) => [{}, calm].map((e) => { const n = `requests ${s[0]}${e === calm ? ' reduced motion' : ''}`; return [n, () => requests(s, e, n)] })),
  ...MORE.map((s) => [`requests ${called(s)}`, () => requests(s, {}, `requests ${called(s)}`)]), ...[SIZES[2], MORE[0]].map((s) => [`requests x-ray ${called(s)}`, () => requests(s, {}, `requests x-ray ${called(s)}`, true)]),
  ...SIZES.flatMap((s) => [[`pages ${s[0]}`, () => pages(s, {}, `pages ${s[0]}`)], [`x-ray ${s[0]}`, () => xray(s, {}, `x-ray ${s[0]}`)]]),
  ['seer sizes 390', () => seerSizes('seer sizes 390')],
  ...[[SIZES[0], {}, 'keys'], [SIZES[0], {}, 'mouse'], ...[...SIZES.slice(1), ...MORE].map((s) => [s, {}, 'touch']), [SIZES[2], calm, 'keys']].map(([s, e, how]) => { const n = `seer ${how} ${called(s)}${e === calm ? ' reduced motion' : ''}`; return [n, () => seer(s, e, how, n)] }),
  ['seer offline 1440', () => noSeer(SIZES[0], 'seer offline 1440')],
  ['x-ray 390 reduced motion', () => xray(SIZES[2], calm, 'x-ray 390 reduced motion')],
  ...SIZES.flatMap((s, i) => [{}, calm].flatMap((e, j) => ['keys', 'tap'].map((how) => { const n = `game ${how} ${s[0]}${e === calm ? ' reduced motion' : ''}`; return [n, () => play(s, e, how, n, 1 + i * 2 + j)] }))),
  ...[SIZES[0], SIZES[2]].flatMap((s) => [[`game button ${s[0]}`, () => herButton(s, {}, `game button ${s[0]}`)], [`game dark ${s[0]}`, () => dark(s, {}, `game dark ${s[0]}`)]]),
  ...SIZES.map((s) => [`game start ${s[0]}`, () => start(s, 'idle', `game start ${s[0]}`)]), ['game start 1440 left', () => start(SIZES[0], 'left', 'game start 1440 left')],
  ['game broken 1440', () => broken(SIZES[0], {}, 'game broken 1440')],
  ['tab order 1440', () => byTab(SIZES[0], {}, 'tab order 1440')], ['tab order 390 reduced motion', () => byTab(SIZES[2], calm, 'tab order 390 reduced motion')],
].filter(([name]) => ONLY === '' || ONLY === 'walks' || name.includes(ONLY))
const failed = [], took = []
const timed = async ([name, run]) => { const from = performance.now(); try { await run() } finally { took.push([Math.round((performance.now() - from) / 1000), name]) } }
// Two browser contexts at once and no more: other work shares this machine.
await Promise.all([1, 2].map(async () => {
  for (let job; (job = jobs.shift());) await timed(job).catch((e) => { failed.push(e); console.error('FAIL', job[0], e.message.split('\n')[0], e.stack.match(/verify-house.mjs:\d+/g)?.join(' < ')) })
}))

if (took.length) console.log(`(opening ${Math.round(opening.reduce((a, b) => a + b) / opening.length)} ms) `+`${took.length} parts in ${Math.round(performance.now() / 1000)} s, the longest: ${took.sort((a, b) => b[0] - a[0]).slice(0, 6).map(([s, n]) => `${n} ${s} s`).join(', ')}`)

// Alone, so the walks above do not share the CPU it slows down. `least`: frames a second; without it 95 % of the frames must keep 60 a second, and while someone draws none may take longer than 34 ms.
const probeAt = SPOTS.find((s) => s.id === 'probe').at
const RATES = [
  ['near view', SIZES[0]], ['near view', SIZES[2]], ['whole house', SIZES[0], { keys: 'z', least: 50 }],
  ['near view, x-ray', SIZES[0], { keys: 'x' }], ['near view, x-ray', SIZES[2], { keys: 'x' }], ['whole house, x-ray', SIZES[0], { keys: 'xz', least: 50 }], ['whole house, x-ray', SIZES[2], { keys: 'xz', least: 50 }],
  ['robot in flight', SIZES[0], { fly: true }], ['robot in flight', SIZES[2], { fly: true }],
  ['drawing for the Seer', SIZES[0], { draw: true }], ['drawing for the Seer', SIZES[2], { draw: true }],
  ['march', SIZES[0], { game: 'march' }], ['march', SIZES[2], { game: 'march' }], ['theft, x-ray', SIZES[0], { keys: 'x', game: 'theft' }], ['theft, x-ray', SIZES[2], { keys: 'x', game: 'theft' }],
]
for (const [what, size, { keys = '', fly = false, draw = false, least = 0, game: part = '' } = {}] of ONLY === '' || ONLY === 'frames' ? RATES : []) {
  const page = await open(size, {}, false, part ? 1 : null)
  if (part === 'march') {
    // As at the end of a round, the figures painted and he beside the Seer.
    await page.evaluate(() => { const g = window.__house.game(); g.figures.forEach((f) => { f.painted = true }); g.found = 5; g.phase = 'home' })
    await until(page, () => window.__house.game().row.length === 5, null)
  }
  for (const k of keys) await page.keyboard.press(k)
  if (fly) { await hold(page, probeAt); await page.keyboard.press('Enter'); await page.waitForSelector('.robot-panel') }
  if (draw) { await page.evaluate(() => { window.__house.world.open = 'seer' }); await page.waitForSelector('.seer-sheet') }
  await page.waitForTimeout(700)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 })
  // The theft begins after 60 units of the way, and is measured from its first frame.
  if (part === 'theft') { await page.keyboard.down('ArrowRight'); await until(page, () => window.__house.game().phase !== 'before'); await page.keyboard.up('ArrowRight') }
  else if (!fly && !draw) await page.keyboard.down('ArrowLeft')
  // Eight drawings by mouse or finger, one after the other, for as long as the frames are counted.
  let going = draw
  const hand = (async () => { for (let i = 3; going; i = (i + 25) % 200) { await drawIt(page, size[3], DRAWINGS[i].strokes); await page.evaluate(() => document.querySelector('.seer-do button').click()) } })()
  const f = await page.evaluate((flying) => new Promise((done) => {
    const at = []; let ask = 0
    const go = (t) => {
      at.push(t)
      // One request after the other, each as soon as the last is done.
      if (flying && !window.__house.talk.busy) document.querySelector(`[data-ask="${[0, 2, 4][ask++ % 3]}"]`).click()
      at.length < 300 ? requestAnimationFrame(go) : done(at.slice(1).map((v, i) => v - at[i]).sort((a, b) => a - b))
    }
    requestAnimationFrame(go)
  }), fly)
  going = false; await hand
  const fps = 1000 / (f.reduce((a, b) => a + b) / f.length), p95 = f[Math.floor(f.length * 0.95)]
  const ok = draw ? f.at(-1) <= 34 : least ? fps >= least : p95 <= 17
  console.log(ok ? 'ok' : 'FAIL', `frames ${what}, ${size[0]} px, CPU 6x slower: ${fps.toFixed(0)} fps, 95% within ${p95.toFixed(1)} ms, worst ${f.at(-1).toFixed(1)} ms`)
  if (!ok) failed.push(what)
  await page.context().close()
}
await browser.close()
if (failed.length) process.exit(1)
