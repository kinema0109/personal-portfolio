/**
 * Checks the Quick view and the shareable links:
 * - #project/<id> and #<case-study> open that place, and Back from it lands on the intro;
 * - moving around keeps the address bar in step, so whatever is open can be copied;
 * - the top bar's Quick view opens the sheet from any state, its links open projects, Esc closes it;
 * - an unknown hash opens the intro;
 * - with PREVIEW_URL set (a `vite preview` of `npm run build`), the built page carries the Quick view
 *   as static HTML, shows it with JavaScript off, and hides it once the app runs.
 *
 * Run the dev server, then: node scripts/verify-quick-view.mjs [url]
 * Static checks too:        PREVIEW_URL=http://127.0.0.1:4173 node scripts/verify-quick-view.mjs [url]
 */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = (process.argv[2] || process.env.ROOM_URL || 'http://127.0.0.1:5181').replace(/\/$/, '')
const preview = process.env.PREVIEW_URL?.replace(/\/$/, '')
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const errors = []

async function open(path, viewport = { width: 1440, height: 900 }, extra = {}) {
  const page = await browser.newPage({ viewport, locale: 'en-US', ...extra })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url + path)
  await page.waitForTimeout(1200)
  return page
}
const hashOf = (page) => page.evaluate(() => window.location.hash)
const introLine = /Hi, I'm Thọ/

try {
  // A shared project link.
  let page = await open('/#project/cbpo')
  assert.equal(await page.locator('#project-title').innerText(), 'CBPO', '#project/cbpo must open CBPO')
  assert.equal(await hashOf(page), '#project/cbpo')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  assert.match(await page.locator('.lines').innerText(), introLine, 'Back from a shared link must land on the intro')
  assert.equal(await hashOf(page), '', 'the intro has no hash')
  await page.close()

  // A shared case study keeps its link while the reader steps through it.
  page = await open('/#cbpo-migration')
  assert.match(await page.locator('.doc').innerText(), /Moving MongoDB off Atlas/, '#cbpo-migration must open the case study')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.waitForTimeout(400)
  assert.equal(await hashOf(page), '#cbpo-migration', 'stepping through a case study keeps its link')
  await page.close()

  // The address bar follows the visitor.
  page = await open('/')
  await page.getByRole('button', { name: 'See projects' }).click()
  await page.waitForTimeout(500)
  assert.equal(await hashOf(page), '#work')
  await page.locator('.choice-menu .choice', { hasText: 'TheAvoTree' }).click()
  await page.waitForTimeout(500)
  assert.equal(await hashOf(page), '#project/theavotree')

  // Quick view from a project, then a project from the Quick view.
  await page.locator('.topbar').getByRole('link', { name: 'Quick view' }).click()
  const sheet = page.locator('dialog.quick-viewer')
  await sheet.waitFor()
  await page.waitForTimeout(300)
  assert.equal(await hashOf(page), '#quick')
  const text = await sheet.innerText()
  for (const fact of ['Hoàng Công Thọ', '1.6 TB', '5 clusters off Atlas', 'thoqb123456@gmail.com', 'Duy Tan University']) {
    assert.ok(text.includes(fact), `the Quick view must show ${fact}`)
  }
  assert.ok(await sheet.locator('a[href="/cv/hoang-cong-tho-cv-public.pdf"][download]').count(), 'the Quick view must offer the CV')
  const focusIn = await page.evaluate(() => !!document.activeElement?.closest('dialog.quick-viewer'))
  assert.ok(focusIn, 'focus must move into the Quick view')

  await sheet.locator('.quick-projects li', { hasText: 'CBPO' }).getByRole('link', { name: 'Case study' }).click()
  await page.waitForTimeout(600)
  assert.equal(await sheet.count(), 0, 'following a link must close the Quick view')
  assert.equal(await hashOf(page), '#cbpo')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  assert.equal(await sheet.count(), 1, 'Back from a project opened from the Quick view returns to it')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  assert.equal(await sheet.count(), 0, 'Esc closes the Quick view')
  assert.equal(await hashOf(page), '#project/theavotree', 'closing it returns to where the reader was')
  await page.close()

  // Unknown links are harmless.
  page = await open('/#nope')
  assert.match(await page.locator('.lines').innerText(), introLine, 'an unknown hash opens the intro')
  await page.close()

  // Phone: the sheet fits the width.
  page = await open('/#quick', { width: 390, height: 844 }, { isMobile: true, hasTouch: true })
  const box = await page.locator('dialog.quick-viewer').boundingBox()
  assert.ok(box && box.x >= 0 && box.x + box.width <= 390.5, 'the Quick view must fit a 390px phone')
  const sw = await page.evaluate(() => document.querySelector('dialog.quick-viewer').scrollWidth - document.querySelector('dialog.quick-viewer').clientWidth)
  assert.ok(sw <= 0, 'the Quick view must not scroll sideways on a phone')
  await page.close()

  if (preview) {
    // The built page: static Quick view for crawlers and for visitors without JavaScript.
    const html = await (await fetch(preview + '/')).text()
    for (const fact of ['quick-static', '1.6 TB', 'CBPO', 'mailto:thoqb123456@gmail.com', 'hoang-cong-tho-cv-public.pdf']) {
      assert.ok(html.includes(fact), `the built index.html must contain ${fact}`)
    }
    const noJs = await browser.newPage({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false })
    await noJs.goto(preview + '/')
    assert.ok(await noJs.locator('.quick-static h1').isVisible(), 'without JavaScript the Quick view is the page')
    await noJs.close()
    const js = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    js.on('pageerror', (e) => errors.push(e.message))
    await js.goto(preview + '/')
    await js.waitForTimeout(1200)
    assert.equal(await js.locator('.quick-static').count(), 0, 'the app replaces the static sheet')
    assert.match(await js.locator('.lines').innerText(), introLine, 'the built app opens on the intro')
    await js.close()
  }

  assert.deepEqual(errors, [], 'no page errors')
  console.log(`quick view and links: ok${preview ? ' (with the built page)' : ''}`)
} finally {
  await browser.close()
}
