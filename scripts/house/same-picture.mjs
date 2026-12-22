/**
 * Compares the running house with the approved pictures of its seven rooms, pixel for pixel: lamps on, reduced motion, Thọ where
 * he stands in the picture; and the workshop in the X-ray. Prints how many pixels differ and where; fails above 0.
 * What a fixture leaves empty is not compared: the sky over the garden, the stairs, the rails and what stood in for them, the study's
 * way in, and the eaves and the floor below an upper room; in the study one packet that waits on the lead, and on the landing Thọ himself,
 * whose lit edge follows the page's own rule.
 * Needs playwright, see scripts/verify-house.mjs. Run: node scripts/house/same-picture.mjs [URL]
 */
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { place, top } from '../../src/house/layout.ts'

/** Where he stands in each picture, from the room's left edge. */
const MAN = { garden: 80, study: 356, hall: 126, workshop: 141, gallery: 146, landing: 126, library: 99 }
const fixture = (name) => `data:image/png;base64,${readFileSync(new URL(`../../tests/fixtures/house-${name}.png`, import.meta.url)).toString('base64')}`
const browser = await chromium.launch({ channel: 'msedge', headless: true })
// Large enough for both floors from end to end, at two device pixels a unit.
const page = await browser.newPage({ viewport: { width: 3800, height: 1200 }, reducedMotion: 'reduce' })
await page.goto(process.argv[2] ?? 'http://localhost:5179/house.html')
await page.waitForFunction(() => window.__house?.game?.() != null && window.__house.cam() != null)
// The small game is there and stays as at the start: else she would take the paint as soon as he is in another room.
await page.evaluate(() => { window.__house.game().phase = 'home' })
await page.keyboard.press('z')
let different = 0
for (const id of [...Object.keys(MAN), 'workshop-xray']) {
  const room = id.split('-')[0], { x, lane } = place(room), xray = id.endsWith('xray')
  await page.evaluate(([x, lane, xray]) => Object.assign(window.__house.world, { x, lane, xray }), [x + MAN[room], lane, xray])
  await page.waitForTimeout(300)
  const result = await page.evaluate(async ([src, x, y, which]) => {
    const img = new Image(); img.src = src; await img.decode()
    const { width: w, height: h } = img, own = new OffscreenCanvas(w, h).getContext('2d')
    own.drawImage(img, 0, 0)
    const cam = window.__house.cam(), left = x - Math.round(cam.x), up = y - Math.round(cam.y), canvas = document.querySelector(which)
    if (left < 0 || up < 0 || left + w > canvas.width || up + h > canvas.height) return { outside: [left, up, canvas.width, canvas.height] }
    const a = own.getImageData(0, 0, w, h).data, b = canvas.getContext('2d').getImageData(left, up, w, h).data, bad = []
    let compared = 0
    for (let i = 0; i < a.length; i += 4) if (a[i + 3] && ++compared && (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2])) bad.push([(i / 4) % w, Math.floor(i / 4 / w)])
    return { compared, different: bad.length, box: bad.length ? [Math.min(...bad.map((p) => p[0])), Math.min(...bad.map((p) => p[1])), Math.max(...bad.map((p) => p[0])), Math.max(...bad.map((p) => p[1]))] : null }
  }, [fixture(id), x, top(lane), xray ? '.house-xray canvas' : '.house > canvas'])
  console.log(id, result)
  if (result.different !== 0) different++
}
await browser.close()
if (different) process.exit(1)
