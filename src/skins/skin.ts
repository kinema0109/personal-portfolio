/**
 * Pixel-dark skin (docs/style/PIXEL_DARK_STYLE.md).
 *
 * The owner chose variant A, Ember (2026-12-02), so it is the default: every visit gets
 * `data-skin="a"` on <html>. `?skin=classic` shows the look from before the skin, and `?skin=b`
 * (Arcane) stays reachable for comparison. Neither is persisted, so a link without the parameter
 * always shows Ember.
 */
export const SKINS = ['a', 'b'] as const
export type Skin = (typeof SKINS)[number]
export const DEFAULT_SKIN: Skin = 'a'

/** The skin a URL's query asks for: a variant, null for the classic look, or the default. */
export function skinFromSearch(search: string): Skin | null {
  const value = new URLSearchParams(search).get('skin')
  if (value === 'classic') return null
  return (SKINS as readonly string[]).includes(value ?? '') ? (value as Skin) : DEFAULT_SKIN
}

export function applySkin(skin: Skin | null, root: HTMLElement = document.documentElement): void {
  if (skin) root.dataset.skin = skin
  else delete root.dataset.skin
}
