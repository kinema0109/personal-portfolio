/**
 * Native-size crops of Thọ for the outfit/face pass (design E1):
 * the seated figure in the room and the dialogue portrait, at 1440×900 and deviceScaleFactor 1, so
 * the crop is judged at 1:1 as the seated-figure handoff requires. Also a 4× nearest-neighbour copy
 * of each for checking single pixels — never for judging the drawing.
 *
 * Run the dev server, then: node scripts/capture-character.mjs [url] [outDir] [label]
 */
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const url = process.argv[2] || 'http://127.0.0.1:5181'
const out = process.argv[3] || 'captures'
const label = process.argv[4] || 'now'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  await page.addInitScript(() => localStorage.setItem('tho-vn:phase', 'night'))
  await page.goto(url)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${out}/${label}-room.png` })
  // The whole seated figure, from head to feet.
  const figure = { x: 520, y: 260, width: 260, height: 340 }
  await page.screenshot({ path: `${out}/${label}-figure-1x.png`, clip: figure })
  const portrait = await page.locator('.portrait').boundingBox()
  await page.screenshot({ path: `${out}/${label}-portrait-1x.png`, clip: portrait })

  // 4× copies: the same pixels, enlarged without smoothing.
  const zoom = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 4, reducedMotion: 'reduce' })
  await zoom.addInitScript(() => localStorage.setItem('tho-vn:phase', 'night'))
  await zoom.goto(url)
  await zoom.waitForTimeout(1500)
  await zoom.screenshot({ path: `${out}/${label}-figure-4x.png`, clip: figure })
  await zoom.screenshot({ path: `${out}/${label}-portrait-4x.png`, clip: portrait })
} finally {
  await browser.close()
}
console.log(`captured the figure and the portrait as ${out}/${label}-*.png`)
