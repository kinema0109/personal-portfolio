import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** The fonts the first screen uses. Fetched with the page, so text does not jump when they arrive. */
const FIRST_FONTS = /(vt323-(latin|vietnamese)-400|be-vietnam-pro-latin-(400|600|700))-normal.*.woff2$/

const preloadFonts: Plugin = {
  name: 'preload-fonts',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((file) => FIRST_FONTS.test(file))
        .map((file) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${file}`, as: 'font', type: 'font/woff2', crossorigin: true },
          injectTo: 'head' as const,
        })),
  },
}

export default defineConfig({
  plugins: [react(), preloadFonts],
})
