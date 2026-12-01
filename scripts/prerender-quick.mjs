/**
 * Writes the Quick view into dist/index.html, inside #root, after `vite build`.
 * Crawlers and ATS tools read static HTML; the app replaces this markup when it mounts.
 *
 * Run by `npm run build`; on its own: node scripts/prerender-quick.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const file = fileURLToPath(new URL('../dist/index.html', import.meta.url))
const MARKER = '<div id="root"></div>'

const vite = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false } })
try {
  const { render } = await vite.ssrLoadModule('/src/prerender.tsx')
  const markup = render()
  const html = readFileSync(file, 'utf8')
  if (!html.includes(MARKER)) throw new Error(`dist/index.html has no empty ${MARKER}; was it already prerendered?`)
  if (!markup.includes('quick-sheet')) throw new Error('the Quick view rendered nothing')
  writeFileSync(file, html.replace(MARKER, `<div id="root">${markup}</div>`))
  console.log(`prerendered the Quick view into dist/index.html (${(markup.length / 1024).toFixed(1)} kB)`)
} finally {
  await vite.close()
}
