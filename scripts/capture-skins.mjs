/**
 * Captures the pixel-dark skin preview (docs/style/PIXEL_DARK_STYLE.md): home, one project card and the
 * open Contact panel, for the current look and each skin variant, at desktop and phone width.
 *
 * Run the dev server, then: node scripts/capture-skins.mjs [url] [outDir] [skins...]
 * Skins: current (= ?skin=classic) | a | b (default: all three). Output: <outDir>/<skin>-<state>-<viewport>.png
 */
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const url = process.argv[2] || 'http://127.0.0.1:5181'
const out = process.argv[3] || 'captures'
const skins = process.argv.slice(4).length ? process.argv.slice(4) : ['current', 'a', 'b']
const project = process.env.CAPTURE_PROJECT || ''
mkdirSync(out, { recursive: true })

const viewports = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } }
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const errors = []

try {
  for (const skin of skins) {
    const query = `?skin=${skin === 'current' ? 'classic' : skin}`
    for (const [vpName, viewport] of Object.entries(viewports)) {
      const page = await browser.newPage({ viewport, locale: 'en-US', reducedMotion: 'reduce' })
      page.on('pageerror', (e) => errors.push(`${skin}/${vpName}: ${e.message}`))
      // Night phase pinned, so every capture shows the same window.
      await page.addInitScript(() => localStorage.setItem('tho-vn:phase', 'night'))
      await page.goto(`${url}/${query}`)
      await page.waitForTimeout(1500)
      await page.screenshot({ path: `${out}/${skin}-home-${vpName}.png` })

      await page.locator('.topbar').getByRole('button', { name: 'Contact' }).click()
      await page.waitForTimeout(400)
      await page.screenshot({ path: `${out}/${skin}-contact-${vpName}.png` })
      await page.keyboard.press('Escape')

      await page.goto(`${url}/${query}#project/${project}`)
      await page.reload()
      await page.waitForTimeout(1500)
      await page.screenshot({ path: `${out}/${skin}-project-${vpName}.png` })
      await page.close()
    }
  }
} finally {
  await browser.close()
}
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`captured ${skins.length * 6} screenshots into ${out}`)
