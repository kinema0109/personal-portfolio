/**
 * Walks through the whole house (house.html) by keyboard and by tap at 1440, 768 and 390 px, with and without reduced
 * motion: into every room and back, up and down the stairs, a change of mind in the middle of them, every thing used.
 * Then the Tab order, the view of the whole house, and the frame rate with a slowed CPU.
 * The walks run with the page's clock three times as fast (50 ms a frame, the longest step the page allows itself); one
 * walk and the frame rate run at the real pace.
 * Needs: npm install --no-save --package-lock=false playwright
 * Run:   node scripts/verify-house.mjs [URL] [WORDS]   (default: the dev server's /house.html; a file:// URL works;
 *        WORDS runs only the parts whose name holds them, without the frame rate)
 */
import { chromium } from 'playwright'
import { FLOOR, PLACES, STAIRS, top, WALK } from '../src/house/layout.ts'
import { SPOTS } from '../src/house/world.ts'

const url = process.argv[2] ?? 'http://localhost:5179/house.html'
const SIZES = [[1440, 900, 1, false], [768, 1024, 2, true], [390, 844, 3, true]]
const middle = (id) => { const p = PLACES.find((q) => q.id === id); return { x: p.x + p.w / 2, lane: p.lane } }
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const check = (ok, message) => { if (!ok) throw Error(message) }

async function open([width, height, deviceScaleFactor, touch], extra = {}, fast = true) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: touch, isMobile: touch, locale: 'en-US', ...extra })
  const page = await context.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  if (fast) await page.addInitScript(() => {
    const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window)
    performance.now = () => now() * 3
    window.requestAnimationFrame = (f) => raf((t) => f(t * 3))
  })
  await page.goto(url)
  await page.waitForFunction(() => window.__house?.cam() != null)
  // Every frame: he is on a floor or on the stairs, inside the house, on screen, and never jumps.
  await page.evaluate(([walk, stairs]) => {
    const { world: w, row } = window.__house
    let x = w.x, y = row()
    const m = window.__walk = { out: null, jump: 0, lanes: {}, unseen: 0, worst: 0 }
    const watch = () => {
      const h = window.__house, c = h.cam()
      const [a, b] = w.lane === 'stairs' ? [stairs.top, stairs.foot] : [walk[w.lane].min, walk[w.lane].max]
      if (w.x < a || w.x > b) m.out = `${w.lane} ${w.x}`
      m.jump = Math.max(m.jump, Math.abs(w.x - x), Math.abs(row() - y) / 2)
      m.lanes[w.lane] = 1
      const sx = (w.x - c.x) * h.scale, sy = (row() - c.y) * h.scale
      m.unseen = sx < 0 || sx > innerWidth || sy < 0 || sy - 71 * h.scale > innerHeight ? m.unseen + 1 : 0
      m.worst = Math.max(m.worst, m.unseen)
      x = w.x; y = row(); requestAnimationFrame(watch)
    }
    watch()
  }, [WALK, STAIRS])
  return page
}
const state = (page) => page.evaluate(() => { const { world: w } = window.__house; return { x: w.x, lane: w.lane, mode: w.mode, used: { ...w.used } } })
const ids = SPOTS.map((s) => s.id)
const until = (page, fn, arg, timeout = 25000) => page.waitForFunction(fn, arg, { timeout, polling: 'raf' })

const used = (page, id, before = 0) => until(page, ([i, b]) => (window.__house.world.used[i] ?? 0) > b, [id, before])

async function finish(page, name, looksAway = false) {
  const m = await page.evaluate(() => window.__walk)
  check(!m.out, `${name}: left the house at ${m.out}`)
  check(m.jump <= 4, `${name}: jumped ${m.jump}`)
  check(looksAway || m.worst < 4, `${name}: off screen for ${m.worst} frames`)
  check(page.errors.length === 0, `${name}: ${page.errors}`)
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: page scrolls sideways`)
  await page.context().close()
  console.log('ok', name, Object.keys(m.lanes).join('+'))
}

/** Holds an arrow until he is at `x`, a unit or two past it. */
async function hold(page, x) {
  const s = await state(page)
  if (Math.abs(s.x - x) < 3) return
  const key = s.x < x ? 'ArrowRight' : 'ArrowLeft'
  await page.keyboard.down(key)
  await until(page, ([to, right]) => (right ? window.__house.world.x >= to - 1 : window.__house.world.x <= to + 1), [x, s.x < x])
  await page.keyboard.up(key)
}
const arrived = (page, lane) => until(page, (l) => window.__house.world.lane === l && !window.__house.world.goal, lane)
async function stairsByKeys(page, to) {
  await hold(page, to === 'upper' ? STAIRS.foot : STAIRS.top)
  await page.keyboard.press(to === 'upper' ? 'ArrowUp' : 's')
  await arrived(page, to)
}
async function goByKeys(page, { x, lane }) {
  if ((await state(page)).lane !== lane) await stairsByKeys(page, lane)
  await hold(page, x)
}

/** Every room in turn, a change of mind on the stairs, and every thing used with Enter. */
async function byKeys(size, extra, name, part, fast = true) {
  const page = await open(size, extra, fast)
  if (part !== 'things') {
    for (const id of WAY[part]) await goByKeys(page, middle(id))
    if (part === 'far') return finish(page, `keys ${name} ${part}`)
    await hold(page, STAIRS.foot)
    await page.keyboard.press('w')
    await until(page, (y) => window.__house.row() < y, top('ground') + 100)
    await page.keyboard.press('ArrowDown')
    await arrived(page, 'ground')
    check((await state(page)).x === STAIRS.foot, `${name}: did not come back down`)
  } else {
    for (const s of SPOTS.filter((q) => !q.go)) {
      await goByKeys(page, { x: s.at, lane: s.lane })
      check((await page.evaluate(() => document.querySelector('.house').dataset.near)) === s.id, `${name}: ${s.id} is not in reach`)
      const before = (await state(page)).used[s.id]
      await page.keyboard.press(s.id === 'lamp' ? 'Space' : 'Enter')
      await used(page, s.id, before)
    }
    await hold(page, STAIRS.foot); await page.keyboard.press('Enter'); await arrived(page, 'upper')
    await page.keyboard.press('Enter'); await arrived(page, 'ground')
  }
  await finish(page, `keys ${name} ${part}`)
}

/** Taps wherever a finger really can: on the thing if it is on screen, else on the floor towards it. */
async function byTap(size, extra, name, part) {
  const page = await open(size, extra)
  const tap = (x, y) => (size[3] ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  const still = () => until(page, () => { const w = window.__house.world; return !w.goal && w.mode !== 'walk' })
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
    if (!hit) { await floorTo(s.at); hit = await find(id) }
    check(hit, `${name}: ${id} cannot be brought on screen`)
    check(hit.small >= 43.9, `${name}: ${id} target is ${hit.small}px`)
    await tap(hit.x, hit.y)
  }
  if (part !== 'things') {
    for (const id of WAY[part]) {
      const to = middle(id)
      if ((await state(page)).lane !== to.lane) { await press(to.lane === 'upper' ? 'upstairs' : 'downstairs'); await arrived(page, to.lane) }
      await floorTo(to.x)
    }
    if (part === 'far') return finish(page, `tap ${name} ${part}`)
    // Up by the button, then in the middle a tap on the ground floor: he turns round. Only where that floor is still on screen.
    await press('upstairs')
    await until(page, (y) => window.__house.world.lane === 'stairs' && window.__house.row() < y, top('ground') + 130)
    const p = await page.evaluate((row) => { const h = window.__house, c = h.cam(); const y = (row - c.y) * h.scale; for (let x = 20; x < innerWidth - 20; x += 10) if (document.elementFromPoint(x, y)?.closest('.house') && !document.elementFromPoint(x, y).closest('button, a')) return { x, y }; return null }, top('ground') + 150)
    check(p, `${name}: no free spot of the ground floor on screen`)
    await tap(p.x, p.y)
    await arrived(page, 'ground')
    // From one floor straight to a place on the other, where both can be seen.
    await page.locator('.house-whole').click()
    await find('upstairs')
    const q = await page.evaluate((row) => { const h = window.__house, c = h.cam(), y = (row - c.y) * h.scale
      // A finger's width off every thing: a touch screen gives a near miss to the button beside it.
      let x = innerWidth * 0.8
      while ([-24, 0, 24].some((dx) => [-24, 0, 24].some((dy) => document.elementFromPoint(x + dx, y + dy)?.closest('button')))) x += 4
      return { x, y }
    }, FLOOR + 9)
    await tap(q.x, q.y)
    await arrived(page, 'upper')
  } else for (const id of ids) {
    const s = SPOTS.find((q) => q.id === id)
    if ((await state(page)).lane !== s.lane) { await press(s.lane === 'upper' ? 'upstairs' : 'downstairs'); await arrived(page, s.lane) }
    const before = (await state(page)).used[id]
    await press(id)
    if (s.go) await arrived(page, s.go)
    else await used(page, id, before)
  }
  await finish(page, `tap ${name} ${part}`)
}

/** Tab goes room by room, shows each thing on screen, and Enter sends him there, by the stairs if need be. */
async function byTab(size, extra, name) {
  const page = await open(size, extra)
  for (const id of ids) {
    await page.keyboard.press('Tab')
    check((await page.evaluate(() => document.activeElement?.dataset?.thing)) === id, `${name}: Tab missed ${id}`)
    await page.waitForTimeout(700)
    const box = await page.locator(`[data-thing=${id}]`).boundingBox()
    check(box.x >= -1 && box.x + box.width <= size[0] + 1 && box.y >= -1 && box.y + box.height <= size[1] + 1, `${name}: ${id} has focus off screen`)
  }
  await page.keyboard.press('Enter')
  await arrived(page, 'ground')
  await finish(page, name, true)
}

/** Z shows both floors at half the scale or, where they do not fit, the largest smaller one, in whole device pixels, and gives the near view back. */
async function wholeHouse(size, extra, name) {
  const page = await open(size, extra)
  const near = await page.evaluate(() => window.__house.scale)
  await page.keyboard.press('z')
  await until(page, (s) => window.__house.scale < s, near)
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  const v = await page.evaluate(() => ({ s: window.__house.scale, y: window.__house.cam().y, h: innerHeight, dpr: devicePixelRatio, on: document.querySelector('.house-whole').getAttribute('aria-pressed') }))
  const px = v.s * v.dpr
  check(Math.abs(px - Math.round(px)) < 1e-6 && Math.round(px) === Math.min(Math.max(1, Math.floor(Math.round(near * v.dpr) / 2)), Math.floor((v.h * v.dpr) / (top('ground') + FLOOR + 30))), `${name}: ${px} device pixels per unit`)
  check(v.y <= 5 && v.y + v.h / v.s >= top('ground') + FLOOR + 30, `${name}: not both floors, ${JSON.stringify(v)}`)
  check(v.on === 'true', `${name}: the button does not say so`)
  await page.keyboard.press('Z')
  await until(page, (s) => window.__house.scale === s, near)
  await finish(page, name)
}

/** Between them: every room by keys and by tap, both ways through the hall and over the stairs. */
const WAY = { far: ['study', 'garden', 'gallery'], near: ['library', 'landing', 'workshop'] }
const calm = { reducedMotion: 'reduce' }
const jobs = [
  ['keys 1440 real pace near', () => byKeys(SIZES[0], {}, '1440 real pace', 'near', false)],
  ...SIZES.flatMap((s) => [{}, calm].flatMap((e) => ['far', 'near', 'things'].flatMap((part) => [['keys', byKeys], ['tap', byTap]].map(([how, go]) => { const n = `${s[0]}${e === calm ? ' reduced motion' : ''}`; return [`${how} ${n} ${part}`, () => go(s, e, n, part)] })))),
  ...SIZES.map((s) => [`whole house ${s[0]}`, () => wholeHouse(s, {}, `whole house ${s[0]}`)]),
  ['tab order 1440', () => byTab(SIZES[0], {}, 'tab order 1440')], ['tab order 390 reduced motion', () => byTab(SIZES[2], calm, 'tab order 390 reduced motion')],
].filter(([name]) => name.includes(process.argv[3] ?? ''))
const failed = []
// Eight at a time: enough to be quick, few enough that every page keeps its frame rate.
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let job; (job = jobs.shift());) await job[1]().catch((e) => { failed.push(e); console.error('FAIL', job[0], e.message.split('\n')[0], e.stack.match(/verify-house.mjs:\d+/g)?.join(' < ')) })
}))

// Alone, so the walks above do not share the CPU it slows down.
for (const [size, rate, whole] of process.argv[3] ? [] : [[SIZES[0], 6, false], [SIZES[0], 6, true], [SIZES[2], 6, false]]) {
  const page = await open(size, {}, false)
  if (whole) await page.keyboard.press('z')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate })
  await page.keyboard.down('ArrowLeft')
  const f = await page.evaluate(() => new Promise((done) => {
    const at = []; const go = (t) => { at.push(t); at.length < 300 ? requestAnimationFrame(go) : done(at.slice(1).map((v, i) => v - at[i]).sort((a, b) => a - b)) }
    requestAnimationFrame(go)
  }))
  console.log(`frames at ${size[0]} px${whole ? ', whole house' : ''}, CPU ${rate}x slower: ${(1000 / (f.reduce((a, b) => a + b) / f.length)).toFixed(0)} fps, 95% within ${f[Math.floor(f.length * 0.95)].toFixed(1)} ms, worst ${f.at(-1).toFixed(1)} ms`)
  await page.context().close()
}
await browser.close()
if (failed.length) process.exit(1)
