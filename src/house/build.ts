/** Put in by vite.house.config.ts; the dev server has none. */
declare const __BUILD__: { commit: string | null; date: string }

/** Which commit this page was built from and when, for the X-ray. Without a known commit only the day of the build. */
export const build = typeof __BUILD__ === 'undefined' ? { commit: null, date: new Date().toISOString().slice(0, 10) } : __BUILD__
export const buildDay = new Date(build.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
