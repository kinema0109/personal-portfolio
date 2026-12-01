/**
 * Checks the recruiter path the owner approved on 2026-12-01:
 * - Contact and the CV are one click away in the top bar, at desktop and at a 360px phone;
 * - the public CV is a PDF with no phone number in it;
 * - closing the Contact panel with Escape does not also step the story back;
 * - project choices carry their outcome, not the job title;
 * - on a portrait phone the textbox gives way to an open panel.
 *
 * Run the dev server, then: node scripts/verify-recruiter-path.mjs [url]
 */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = process.argv[2] || process.env.ROOM_URL || 'http://127.0.0.1:5181'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const errors = []

async function open(viewport, extra = {}) {
  const page = await browser.newPage({ viewport, locale: 'en-US', ...extra })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.waitForTimeout(1200)
  return page
}

try {
  // ── Desktop ────────────────────────────────────────────────────
  const page = await open({ width: 1440, height: 900 })
  const contact = page.locator('.topbar').getByRole('button', { name: 'Contact' })
  const cv = page.locator('.topbar').getByRole('link', { name: 'Download CV (PDF)' })
  assert.equal(await contact.count(), 1, 'the top bar must carry a Contact button')
  assert.equal(await cv.count(), 1, 'the top bar must carry a CV download')

  // The public CV: a real PDF, served, without the phone number or a tel: link.
  const href = await cv.getAttribute('href')
  assert.ok(await cv.getAttribute('download'), 'the CV link must download')
  const res = await page.request.get(new URL(href, url).toString())
  assert.equal(res.status(), 200, `the CV must be served, got ${res.status()} for ${href}`)
  const pdf = (await res.body()).toString('latin1')
  assert.ok(pdf.startsWith('%PDF'), 'the CV must be a PDF')
  assert.ok(!pdf.includes('44495192') && !pdf.includes('tel:'), 'the public CV must not carry the phone number')
  assert.ok(pdf.includes('github.com/kinema0109'), 'the CV must link to github.com/kinema0109')

  // Move the story one step, so a stray "back" would be visible.
  await page.getByRole('button', { name: 'Next' }).click()
  await page.waitForTimeout(400)
  const before = await page.locator('.lines').innerText()

  await contact.click()
  const panel = page.getByRole('dialog', { name: 'Get in touch' })
  await panel.waitFor()
  assert.equal(await contact.getAttribute('aria-expanded'), 'true')
  assert.equal(await panel.locator('a[href^="mailto:"]').count(), 1, 'the panel must offer the email')
  assert.equal(await panel.locator('a[href="https://github.com/kinema0109"]').count(), 1, 'the panel must link GitHub')
  assert.equal(await panel.locator('a[href*="linkedin.com"]').count(), 1, 'the panel must link LinkedIn')
  assert.equal(await panel.getByRole('button', { name: /^Copy / }).count(), 1, 'the panel must offer Copy')
  const focusIn = await page.evaluate(() => !!document.activeElement?.closest('.contact-pop'))
  assert.ok(focusIn, 'opening the panel must move focus into it')

  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  assert.equal(await panel.count(), 0, 'Escape must close the Contact panel')
  assert.equal(await page.locator('.lines').innerText(), before, 'Escape on the panel must not step the story back')
  const focusBack = await page.evaluate(() => document.activeElement?.classList.contains('nav-contact'))
  assert.ok(focusBack, 'closing with Escape must return focus to the Contact button')

  // A click elsewhere closes it too.
  await contact.click()
  await panel.waitFor()
  await page.mouse.click(700, 300)
  await page.waitForTimeout(300)
  assert.equal(await panel.count(), 0, 'a click outside must close the Contact panel')

  // Project choices show the result.
  await page.getByRole('button', { name: 'See projects' }).click()
  await page.waitForTimeout(600)
  const cbpo = page.locator('.choice-menu .choice', { hasText: 'CBPO' })
  assert.match(await cbpo.innerText(), /5 clusters off Atlas/, 'the CBPO choice must show its outcome')
  await page.close()

  // ── Phones ─────────────────────────────────────────────────────
  for (const width of [360, 390]) {
    const phone = await open({ width, height: 800 }, { isMobile: true, hasTouch: true })
    const bar = await phone.locator('.topbar').boundingBox()
    for (const name of ['Contact', 'Download CV (PDF)']) {
      const el = phone.locator('.topbar').getByRole(name === 'Contact' ? 'button' : 'link', { name })
      const box = await el.boundingBox()
      assert.ok(box && box.x >= 0 && box.x + box.width <= width + 0.5, `${name} must sit on screen at ${width}px`)
      assert.ok(box.y >= bar.y && box.y + box.height <= bar.y + bar.height + 0.5, `${name} must stay in the top bar at ${width}px`)
    }
    const scrollW = await phone.evaluate(() => document.documentElement.scrollWidth)
    assert.ok(scrollW <= width, `no horizontal overflow at ${width}px (scrollWidth ${scrollW})`)

    const plain = (await phone.locator('.dialogue').boundingBox()).height
    await phone.getByRole('button', { name: 'Profile' }).click()
    await phone.waitForTimeout(700)
    const withPanel = (await phone.locator('.dialogue').boundingBox()).height
    assert.ok(withPanel < plain, `the textbox must shrink while a panel is open at ${width}px (${withPanel} vs ${plain})`)
    const lines = phone.locator('.lines')
    const clipped = await lines.evaluate((el) => el.scrollHeight > el.clientHeight + 1)
    assert.ok(!clipped, 'the shrunk textbox must still show its whole line')
    await phone.close()
  }

  assert.deepEqual(errors, [], 'no page errors')
  console.log('recruiter path: ok')
} finally {
  await browser.close()
}
