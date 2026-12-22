import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** The walkable house, built on its own after the site so the home page's bundle does not change by a byte. */
export default defineConfig({
  plugins: [react()],
  build: { emptyOutDir: false, copyPublicDir: false, assetsDir: 'house', rollupOptions: { input: 'house.html' } },
})
