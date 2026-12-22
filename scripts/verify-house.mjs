/**
 * Walks through the house (house.html) and uses everything in the finished part, by keyboard and by tap, at
 * 1440, 768 and 390 px, once more with reduced motion, then measures frame rate with a slowed CPU.
 * Needs: npm install --no-save --package-lock=false playwright
 * Run:   node scripts/verify-house.mjs [URL]   (default: the dev server's /house.html; a file:// URL works)
 */
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://127.0.0.1:5179/house.html'
const SIZES = [[1440, 900, 1, false], [768, 1024, 2, true], [390, 844, 3, true]]
const WALLS = { min: 16, max: 344 }
const ROOM = { w: 360, h: 225 }
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const check = (ok, message) => { if (!ok) throw Error(message) }

async function open([width, height, deviceScaleFactor, touch], extra = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: touch, isMobile: touch, locale: 'en-US', ...extra })
  const page = await context.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.goto(url)
  await page.waitForFunction(() => window.__house?.cam() != null)
  // Every frame: he is between the outer walls, and never jumps further than one long frame allows.
  await page.evaluate(() => {
    const w = window.__house.world
    let x = w.x
    window.__walk = { min: x, max: x, jump: 0 }
    const watch = () => { const m = window.__walk; m.min = Math.min(m.min, w.x); m.max = Math.max(m.max, w.x); m.jump = Math.max(m.jump, Math.abs(w.x - x)); x = w.x; requestAnimationFrame(watch) }
    watch()
  })
  return page
}
const state = (page) => page.evaluate(() => { const { world: w } = window.__house; return { x: w.x, mode: w.mode, reacted: { ...w.reacted } } })
const ids = (page) => page.$$eval('[data-thing]', (all) => all.map((b) => b.dataset.thing))

const used = (page, id, before, timeout) =>
  page.waitForFunction(([i, b]) => window.__house.world.reacted[i] !== undefined && window.__house.world.reacted[i] !== b, [id, before ?? null], { timeout })

/** Every canvas pixel outside the finished part is the one plain night colour. */
const nightBeside = ({ w, h }) => {
  const c = document.querySelector('canvas'), { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
  const s = window.__house.scale, m = new DOMMatrix(getComputedStyle(document.querySelector('.house-things')).transform)
  const left = Math.round(m.e / s), top = Math.round(m.f / s)
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (x >= left && x < left + w && y >= top && y < top + h) continue
    const i = (y * c.width + x) * 4
    if (data[i] !== 0x14 || data[i + 1] !== 0x18 || data[i + 2] !== 0x30) return false
  }
  return left <= Math.max(0, (c.width - w) / 2 + 1) && left + w >= Math.min(c.width, (c.width + w) / 2 - 1)
}

async function finish(page, name) {
  const m = await page.evaluate(() => window.__walk)
  check(m.min >= WALLS.min && m.max <= WALLS.max, `${name}: left the house ${JSON.stringify(m)}`)
  check(m.jump <= 4, `${name}: jumped ${m.jump}`)
  check(await page.evaluate(nightBeside, ROOM), `${name}: something is drawn beside the finished part`)
  check(page.errors.length === 0, `${name}: ${page.errors}`)
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: page scrolls sideways`)
  await page.context().close()
  console.log('ok', name, `x ${m.min.toFixed(0)}..${m.max.toFixed(0)}`)
}

/** Arrow keys until the thing is the one in reach, then Enter. */
async function byKeys(size, extra, name) {
  const page = await open(size, extra)
  await page.keyboard.down('ArrowLeft')
  await page.waitForFunction((x) => window.__house.world.x === x, WALLS.min, { timeout: 9000 })
  await page.waitForTimeout(200)
  await page.keyboard.up('ArrowLeft')
  for (const id of await ids(page)) {
    const inReach = (want) => document.querySelector('.house').dataset.near === want
    const { at, x } = await page.evaluate((l) => {
      const b = document.querySelector(`[data-thing=${l}]`)
      return { at: parseFloat(b.style.left) + parseFloat(b.style.width) / 2, x: window.__house.world.x * window.__house.scale }
    }, id)
    if (!(await page.evaluate(inReach, id))) {
      const key = at < x ? 'ArrowLeft' : 'ArrowRight'
      await page.keyboard.down(key)
      await page.waitForFunction(inReach, id, { timeout: 9000, polling: 'raf' })
      await page.keyboard.up(key)
      await page.waitForTimeout(80)
    }
    const before = (await state(page)).reacted[id]
    await page.keyboard.press(id === 'lamp' ? 'Space' : 'Enter')
    await used(page, id, before, 6000)
    await page.waitForTimeout(60)
  }
  await page.keyboard.down('d')
  await page.waitForFunction((x) => window.__house.world.x === x, WALLS.max, { timeout: 12000 })
  await page.waitForTimeout(200)
  await page.keyboard.up('d')
  await finish(page, `keys ${name}`)
}

/** Taps the floor until the thing is on screen, then taps the thing itself. */
async function byTap(size, extra, name) {
  const page = await open(size, extra)
  const tap = (x, y) => (size[3] ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  for (const id of await ids(page)) {
    let hit = null
    for (let tries = 0; !hit; tries++) {
      check(tries < 14, `${name}: ${id} cannot be brought on screen`)
      const seen = await page.evaluate((i) => {
        const r = document.querySelector(`[data-thing=${i}]`).getBoundingClientRect()
        // Any point of the thing that a finger can really hit.
        for (const fy of [0.5, 0.25, 0.75, 0.9]) for (const fx of [0.5, 0.25, 0.75, 0.1, 0.9]) {
          const x = r.left + r.width * fx, y = r.top + r.height * fy
          if (x > 4 && x < innerWidth - 4 && document.elementFromPoint(x, y)?.dataset?.thing === i) return { x, y, small: Math.min(r.width, r.height) }
        }
        return { side: r.left + r.width / 2 < innerWidth / 2 ? -1 : 1 }
      }, id)
      if (seen.x !== undefined) { check(seen.small >= 43.9, `${name}: ${id} target is ${seen.small}px`); hit = seen; break }
      // The floor strip in front of the furniture, below everything that can be used.
      const floor = await page.evaluate(() => document.querySelector('.house-things').getBoundingClientRect().top + 194 * window.__house.scale)
      await tap(seen.side < 0 ? 24 : size[0] - 24, Math.min(size[1] - 12, floor))
      await page.waitForTimeout(900)
    }
    const before = (await state(page)).reacted[id]
    await tap(hit.x, hit.y)
    await used(page, id, before, 9000)
  }
  await finish(page, `tap ${name}`)
}

/** Tab reaches every thing in order, shows it on screen, and Enter sends him there. */
async function byTab(size) {
  const page = await open(size)
  const all = await ids(page)
  for (const id of all) {
    await page.keyboard.press('Tab')
    check((await page.evaluate(() => document.activeElement?.dataset?.thing)) === id, `Tab missed ${id}`)
  }
  await page.waitForTimeout(1500)
  const box = await page.locator('[data-thing=lamp]').boundingBox()
  check(box.x >= 0 && box.x + box.width <= size[0], 'the focused thing is off screen')
  await page.keyboard.press('Enter')
  await used(page, 'lamp', undefined, 9000)
  await finish(page, 'tab order')
}

const calm = { reducedMotion: 'reduce' }
const results = await Promise.allSettled([
  ...SIZES.flatMap((s) => [byKeys(s, {}, `${s[0]}`), byTap(s, {}, `${s[0]}`)]),
  byTap(SIZES[2], calm, '390 reduced motion'), byKeys(SIZES[0], calm, '1440 reduced motion'), byTab(SIZES[0]),
])
const failed = results.filter((r) => r.status === 'rejected')
failed.forEach((f) => console.error('FAIL', f.reason.message.split('\n')[0], f.reason.stack.match(/verify-house.mjs:\d+/g)?.join(' < ')))

// Alone, so the walks above do not share the CPU it slows down.
for (const [size, rate] of [[SIZES[0], 6], [SIZES[2], 6]]) {
  const page = await open(size)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate })
  await page.keyboard.down('ArrowRight')
  const f = await page.evaluate(() => new Promise((done) => {
    const at = []; const go = (t) => { at.push(t); at.length < 300 ? requestAnimationFrame(go) : done(at.slice(1).map((v, i) => v - at[i]).sort((a, b) => a - b)) }
    requestAnimationFrame(go)
  }))
  console.log(`frames at ${size[0]} px, CPU ${rate}x slower: ${(1000 / (f.reduce((a, b) => a + b) / f.length)).toFixed(0)} fps, 95% within ${f[Math.floor(f.length * 0.95)].toFixed(1)} ms, worst ${f.at(-1).toFixed(1)} ms`)
  await page.context().close()
}
await browser.close()
if (failed.length) process.exit(1)
