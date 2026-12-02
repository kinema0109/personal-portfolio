/**
 * Pixel-dark skin preview switch (docs/style/PIXEL_DARK_STYLE.md).
 *
 * `?skin=a` (Ember) or `?skin=b` (Arcane) puts `data-skin` on <html>; anything else, or no parameter,
 * leaves the site as it is. Not persisted: the preview is opt-in per link, so a shared link without the
 * parameter always shows the approved look.
 */
export const SKINS = ['a', 'b'] as const
export type Skin = (typeof SKINS)[number]

export function skinFromSearch(search: string): Skin | null {
  const value = new URLSearchParams(search).get('skin')
  return (SKINS as readonly string[]).includes(value ?? '') ? (value as Skin) : null
}

export function applySkin(skin: Skin | null, root: HTMLElement = document.documentElement): void {
  if (skin) root.dataset.skin = skin
  else delete root.dataset.skin
}
