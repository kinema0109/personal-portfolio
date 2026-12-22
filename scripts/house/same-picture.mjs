/**
 * Compares the running house with the approved pictures of the workshop, pixel for pixel: lamp on, reduced motion, Thọ where he
 * starts; and the same in the X-ray. Prints how many of the 480 x 300 pixels differ and where; fails above 0.
 * Needs playwright, see scripts/verify-house.mjs. Run: node scripts/house/same-picture.mjs [URL]
 */
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { place, STOREY } from '../../src/house/layout.ts'

const fixture = (name) => `data:image/png;base64,${readFileSync(new URL(`../../tests/fixtures/${name}.png`, import.meta.url)).toString('base64')}`
const browser = await chromium.launch({ channel: 'msedge', headless: true })
// Wide enough to hold the whole room and a part of the hall, at three device pixels a unit.
const page = await browser.newPage({ viewport: { width: 1800, height: 900 }, reducedMotion: 'reduce' })
await page.goto(process.argv[2] ?? 'http://localhost:5179/house.html')
await page.waitForFunction(() => window.__house?.cam() != null)
let different = 0
for (const [name, canvas] of [['house-workshop', '.house > canvas'], ['house-workshop-xray', '.house-xray canvas']]) {
  if (name.endsWith('xray')) await page.keyboard.press('x')
  await page.waitForTimeout(300)
  const result = await page.evaluate(async ([src, x, y, which]) => {
    const img = new Image(); img.src = src; await img.decode()
    const { width: w, height: h } = img, own = new OffscreenCanvas(w, h).getContext('2d')
    own.drawImage(img, 0, 0)
    const cam = window.__house.cam(), left = x - Math.round(cam.x), up = y - Math.round(cam.y), canvas = document.querySelector(which)
    if (left < 0 || up < 0 || left + w > canvas.width || up + h > canvas.height) return { outside: [left, up, canvas.width, canvas.height] }
    const a = own.getImageData(0, 0, w, h).data, b = canvas.getContext('2d').getImageData(left, up, w, h).data, bad = []
    for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) bad.push([(i / 4) % w, Math.floor(i / 4 / w)])
    return { pixels: w * h, different: bad.length, box: bad.length ? [Math.min(...bad.map((p) => p[0])), Math.min(...bad.map((p) => p[1])), Math.max(...bad.map((p) => p[0])), Math.max(...bad.map((p) => p[1]))] : null }
  }, [fixture(name), place('workshop').x, STOREY, canvas])
  console.log(name, result)
  if (result.different !== 0) different++
}
await browser.close()
if (different) process.exit(1)
