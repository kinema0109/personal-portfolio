/**
 * 200 drawings of the data set's test part (page-200.json, ten a word), drawn as pointer events on the sheet in the house: by mouse at 1440 px,
 * by finger at 390 px. Right is what the first bar says once the hand rests; at most two points below the test part's 95.82 % are allowed.
 * Two pages at once, six and a half minutes, most of it by finger: a page hears of one touch a frame. Needs playwright, see scripts/verify-house.mjs. Run: node scripts/house/seer/through-page.mjs [URL]
 */
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const all = JSON.parse(readFileSync(new URL('./page-200.json', import.meta.url), 'utf8'))
const browser = await chromium.launch({ channel: 'msedge', headless: true })
let failed = false
await Promise.all([[1440, 900, 1, false], [390, 844, 3, true]].map(async ([width, height, deviceScaleFactor, touch]) => {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: touch, isMobile: touch })).newPage(), cdp = await page.context().newCDPSession(page)
  const wrong = [], errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(process.argv[2] ?? 'http://localhost:4173/house.html')
  await page.waitForFunction(() => window.__house?.cam() != null)
  await page.evaluate(() => { window.__house.world.open = 'seer' })
  await page.waitForSelector('.seer-sheet'); await page.waitForTimeout(400)
  const b = await page.locator('.seer-sheet').boundingBox(), k = (Math.min(b.width, b.height) * 0.84) / 255
  const send = (kind, p) => touch ? cdp.send('Input.dispatchTouchEvent', { type: ['touchStart', 'touchMove', 'touchEnd'][kind], touchPoints: kind === 2 ? [] : [p] })
    : cdp.send('Input.dispatchMouseEvent', { type: ['mousePressed', 'mouseMoved', 'mouseReleased'][kind], ...p, button: 'left', buttons: kind === 2 ? 0 : 1, clickCount: 1 })
  for (const { word, strokes } of all) {
    for (const s of strokes) {
      let p
      for (let i = 0; i < s.length; i += 2) { p = { x: b.x + b.width / 2 + (s[i] - 127.5) * k, y: b.y + b.height / 2 + (s[i + 1] - 127.5) * k }; await send(i ? 1 : 0, p) }
      await send(2, p)
    }
    await page.waitForTimeout(520)
    const said = await page.locator('.seer-bars li:first-child span').first().textContent()
    if (said !== word) wrong.push(`${word}, taken for ${said}`)
    await page.evaluate(() => document.querySelector('.seer-do button').click()); await page.waitForTimeout(60)
  }
  const share = ((all.length - wrong.length) / all.length) * 100
  console.log(`${width} px: ${all.length - wrong.length} of ${all.length} right, ${share.toFixed(1)} %; page errors: ${errors.length}; wrong: ${wrong.join('; ')}`)
  if (share < 93.82 || errors.length) failed = true
}))
await browser.close()
if (failed) process.exit(1)
