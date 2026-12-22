// @ts-expect-error This repo has no @types/node.
import { execFileSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

declare const process: { env: Record<string, string | undefined> }

const git = (...args: string[]): string | null => {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null } catch { return null }
}
/** The commit and its day, for the X-ray (src/house/build.ts); without git the day of the build. */
const sha = process.env.VERCEL_GIT_COMMIT_SHA || git('rev-parse', 'HEAD')
const build = { commit: sha?.slice(0, 7) ?? null, date: (sha && git('show', '-s', '--format=%cs', sha)) || new Date().toISOString().slice(0, 10) }

/** The walkable house, built on its own after the site so the home page's bundle does not change by a byte. Mode `single` is for scripts/house/single_file.py: nothing is loaded later. */
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: { __BUILD__: JSON.stringify(build) },
  build: { emptyOutDir: false, copyPublicDir: false, assetsDir: 'house', rollupOptions: { input: 'house.html', output: { inlineDynamicImports: mode === 'single' } } },
}))
