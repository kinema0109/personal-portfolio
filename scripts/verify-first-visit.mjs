/**
 * Checks the first visit and the phone layout:
 * - the PC, the album and the drawer are lit and named on the first visit only, with or without motion;
 * - their names stay off the locked swords and figures, off the textbox and on the screen;
 * - they open from the keyboard while lit;
 * - on a phone the room stands on the textbox, with no empty floor between them, and choices open
 *   between the desk and the textbox, with the desk and every choice in reach.
 *
 * Run the dev server, then: node scripts/verify-first-visit.mjs [url]
 */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = process.argv[2] || process.env.ROOM_URL || 'http://127.0.0.1:5181'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

const sizes = [[1440, 900], [1024, 768], [768, 1024], [320, 667], [360, 667], [390, 667], [430, 667], [360, 800], [390, 844], [430, 932], [320, 568], [640, 400]]
const check = async ([width, height], reducedMotion) => {
  const at = `${width}x${height} ${reducedMotion}`
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-US', reducedMotion })
  const page = await context.newPage()
  const names = page.locator('.hotspot.is-lit .hotspot-label')
  await page.goto(url)
  await names.first().waitFor()
  await page.waitForTimeout(1500)

  const readLit = () => page.evaluate(() => {
    const box = (el) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom } }
    return {
      labels: [...document.querySelectorAll('.hotspot.is-lit .hotspot-label')].map((el) => ({ text: el.textContent, opacity: getComputedStyle(el).opacity, ...box(el) })),
      locked: ['swords', 'gran', 'armageddon', 'seer', 'alpha'].flatMap((name) => [...document.querySelectorAll(`[data-reference="${name}"]`)].map(box)),
      face: (() => {
        // The head in scene units, placed by the camera.
        const svg = document.querySelector('.scene svg')
        const [x, y, w] = svg.getAttribute('viewBox').split(' ').map(Number)
        const k = innerWidth / w
        return { left: (154 - x) * k, top: (50 - y) * k, right: (180 - x) * k, bottom: (68 - y) * k }
      })(),
      drawer: box(document.querySelector('.hotspot-drawer')),
      dialogue: box(document.querySelector('.dialogue')),
    }
  })
  const checkLabels = (lit) => {
  assert.equal(lit.labels.length, 3, `${at}: three things are named`)
  assert.ok(lit.locked.length === 5, `${at}: every locked piece must be found to be checked`)
  for (const label of lit.labels) {
    assert.equal(label.opacity, '1', `${at}: "${label.text}" must show without a pointer`)
    assert.ok(label.left >= 0 && label.right <= width, `${at}: "${label.text}" must stay on the screen`)
    assert.ok(!lit.locked.some((s) => overlaps(label, s)), `${at}: "${label.text}" must not cover a locked piece`)
    assert.ok(!overlaps(label, lit.dialogue), `${at}: "${label.text}" must not run under the textbox`)
    assert.ok(!overlaps(label, lit.face), `${at}: "${label.text}" must not cover his face`)
    assert.ok(!lit.labels.some((other) => other !== label && overlaps(label, other)), `${at}: "${label.text}" must not cover another name`)
  }
  }
  const lit = await readLit()
  checkLabels(lit)
  if (width < 600 && height > width) {
    const gap = lit.dialogue.top - lit.drawer.bottom
    assert.ok(gap < 32, `${at}: ${Math.round(gap)}px of empty floor under the desk`)
  }

  // Upright phones: the menu sits between the desk and the textbox, and everything takes a tap.
  if (width < 600 && height >= 640) {
    await page.locator('.btn-next').click()
    await page.locator('.choice').nth(2).waitFor()
    await page.waitForTimeout(900)
    const withMenu = await readLit()
    checkLabels(withMenu)
    const menu = await page.locator('.choice-menu').boundingBox()
    assert.ok(menu.y >= withMenu.drawer.bottom, `${at}: the choices must sit below the desk`)
    assert.ok(withMenu.dialogue.top - (menu.y + menu.height) < 16, `${at}: the choices must sit right above the textbox`)
    const missed = await page.evaluate(() =>
      [...document.querySelectorAll('.choice, .hotspot.is-lit')].filter((el) => {
        const r = el.getBoundingClientRect()
        return Math.min(r.width, r.height) < 20 || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }).map((el) => el.textContent))
    assert.deepEqual(missed, [], `${at}: every choice and desk object must take a tap`)
    assert.equal(await page.locator('.choice').count(), 3)
  }

  // Lit things still open from the keyboard, with the focus ring.
  await page.locator('.hotspot-drawer').focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => location.hash === '#cv')
  assert.equal(await names.count(), 0, `${at}: the names leave with the opening scene`)

  await page.goto(url)
  await page.reload()
  await page.locator('.hotspot-album').waitFor()
  assert.equal(await names.count(), 0, `${at}: nothing is lit on the second visit`)
  await context.close()
}

try {
  const queue = sizes.map((size, i) => [size, i % 2 ? 'reduce' : 'no-preference'])
  await Promise.all([1, 2, 3, 4].map(async () => {
    for (let job; (job = queue.shift()); ) await check(...job)
  }))
  await check([1440, 900], 'reduce')
  console.log(`PASS first visit: lit once at ${sizes.length} sizes, names clear of the locked pieces and the textbox`)
} finally {
  await browser.close()
}
