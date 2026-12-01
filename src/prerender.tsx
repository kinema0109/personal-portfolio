import { renderToStaticMarkup } from 'react-dom/server'
import { QuickSheet } from './components/QuickView'
import { CONTENT } from './content'

/**
 * Build-time only (scripts/prerender-quick.mjs): the Quick view as static HTML, written into
 * dist/index.html inside #root. Crawlers, ATS tools and visitors without JavaScript read the whole
 * profile from it; the app replaces it when it mounts. Same component as the in-app sheet, so the two
 * cannot drift apart.
 */
export function render(): string {
  return renderToStaticMarkup(
    <div className="quick-static">
      <QuickSheet content={CONTENT.en} page />
    </div>,
  )
}
