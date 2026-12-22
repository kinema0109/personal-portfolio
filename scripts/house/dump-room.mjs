/**
 * Dumps the present room (src/art/ApartmentScene.tsx) as plain rectangles, so the walkable house can
 * bake the very same pixels without the home page's code changing or being loaded.
 * Run from the repo root: node scripts/house/dump-room.mjs OUT.json
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../..', import.meta.url))
const vite = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false } })
try {
  const { ApartmentScene } = await vite.ssrLoadModule('/src/art/ApartmentScene.tsx')
  const render = (over) => renderToStaticMarkup(createElement(ApartmentScene, {
    viewBox: '0 0 400 180', phase: 'night', zombie: null, slime: null, power: 'on', screen: 'code',
    speaking: false, sparkle: false, suns: [], shroom: { grown: true, flash: 0, nudge: 0 }, charge: 0,
    energy: { seconds: 0, build: 0, okFor: 0 }, fanSpeed: 'low', highlight: null, lit: false, ...over,
  }))
  const sun = { id: 1, x: 0, y: 0, state: 'idle', plant: 'sunflower', size: 'normal', origin: { x: 0, y: 0 } }
  writeFileSync(process.argv[2], JSON.stringify({
    room: render({}), walkers: render({ zombie: 1, slime: 1, suns: [sun] }), dark: render({ power: 'off' }),
  }))
} finally {
  await vite.close()
}
