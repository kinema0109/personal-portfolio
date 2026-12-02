import type { CSSProperties } from 'react'
import { site } from '../content/site'
import type { SpeakerId } from '../content/types'
import { useLocale } from '../i18n/LocaleProvider'
import { C, type Px } from './palette'
import { PixelRects } from './PixelRects'

const HAIR = '#202027'
const HAIR_LIT = '#59505a'
const SKIN = '#dfac8e'
const SKIN_SHADE = '#c39077'
const SKIN_LIT = '#e9ba9b'
const GLASS = '#675653'
const EYE = '#352c2c'
const LIP = '#ab7771'

/** Thọ's 24×32 portrait. The original likeness sits above the new overshirt and tee. */
const THO: Px[] = [
  [0, 0, 24, 32, C.slate],
  // Terracotta overshirt over a light crew-neck tee.
  [8, 19, 1, 1, '#573e46'], [9, 19, 1, 1, '#a4776a'], [10, 19, 2, 1, '#e9ba9b'], [12, 19, 3, 1, '#dfac8e'],
  [15, 19, 2, 1, '#573e46'], [17, 19, 1, 1, '#191923'], [7, 20, 1, 1, '#191923'], [8, 20, 1, 2, '#a4776a'],
  [9, 20, 2, 1, '#573e46'], [11, 20, 4, 2, '#dfac8e'], [15, 20, 1, 1, '#573e46'], [16, 20, 1, 1, '#a4776a'],
  [17, 20, 1, 1, '#573e46'], [18, 20, 2, 1, '#191923'], [6, 21, 1, 1, '#191923'], [7, 21, 1, 1, '#573e46'],
  [9, 21, 1, 1, '#573e46'], [10, 21, 1, 1, '#8a7d69'], [15, 21, 2, 2, '#573e46'], [17, 21, 2, 1, '#a4776a'],
  [19, 21, 3, 1, '#191923'], [4, 22, 2, 1, '#191923'], [6, 22, 1, 1, '#573e46'], [7, 22, 1, 1, '#a4776a'],
  [8, 22, 2, 1, '#573e46'], [10, 22, 2, 1, '#8a7d69'], [12, 22, 1, 1, '#dfac8e'], [13, 22, 2, 1, '#8a7d69'],
  [17, 22, 1, 1, '#a4776a'], [18, 22, 3, 1, '#573e46'], [21, 22, 2, 1, '#191923'], [2, 23, 3, 1, '#191923'],
  [5, 23, 1, 1, '#a4776a'], [6, 23, 3, 2, '#573e46'], [9, 23, 4, 1, '#e6d9bc'], [13, 23, 1, 1, '#bead90'],
  [14, 23, 1, 2, '#8a7d69'], [15, 23, 7, 2, '#573e46'], [22, 23, 1, 1, '#191923'], [1, 24, 2, 1, '#191923'],
  [3, 24, 2, 1, '#a4776a'], [5, 24, 1, 2, '#7c5654'], [9, 24, 5, 2, '#e6d9bc'], [22, 24, 2, 1, '#191923'],
  [0, 25, 2, 1, '#191923'], [2, 25, 2, 1, '#a4776a'], [4, 25, 1, 1, '#573e46'], [6, 25, 2, 1, '#573e46'],
  [8, 25, 1, 1, '#bead90'], [14, 25, 10, 1, '#573e46'], [0, 26, 1, 2, '#7c5654'], [1, 26, 2, 1, '#a4776a'],
  [3, 26, 2, 2, '#573e46'], [5, 26, 2, 6, '#7c5654'], [7, 26, 1, 1, '#573e46'], [8, 26, 6, 3, '#e6d9bc'],
  [14, 26, 2, 1, '#573e46'], [16, 26, 1, 1, '#bead90'], [17, 26, 7, 4, '#573e46'], [1, 27, 1, 1, '#573e46'],
  [2, 27, 1, 1, '#a4776a'], [7, 27, 1, 5, '#bead90'], [14, 27, 1, 1, '#8a7d69'], [15, 27, 1, 1, '#573e46'],
  [16, 27, 1, 3, '#7c5654'], [0, 28, 5, 4, '#573e46'], [14, 28, 2, 1, '#8a7d69'], [8, 29, 5, 3, '#e6d9bc'],
  [13, 29, 3, 2, '#8a7d69'], [16, 30, 8, 1, '#573e46'], [13, 31, 4, 1, '#8a7d69'], [17, 31, 7, 1, '#573e46'],

  // Short swept hair, wider at the crown, exposing the forehead.
  [8, 2, 8, 1, HAIR], [6, 3, 11, 1, HAIR],
  [5, 4, 13, 3, HAIR], [4, 6, 15, 3, HAIR],
  [7, 3, 6, 1, HAIR_LIT], [6, 4, 4, 1, HAIR_LIT],
  // Broad face narrowing gradually to the chin.
  [8, 6, 8, 1, SKIN], [6, 7, 11, 2, SKIN],
  [6, 9, 12, 7, SKIN], [7, 16, 10, 2, SKIN],
  [8, 18, 8, 1, SKIN_SHADE], [9, 18, 6, 1, SKIN],
  [7, 7, 3, 2, SKIN_LIT], [6, 9, 1, 6, SKIN_LIT],
  [17, 9, 1, 6, SKIN_SHADE], [16, 15, 1, 2, SKIN_SHADE],
  [15, 17, 1, 1, SKIN_SHADE],
  // Ears and slim temples. No hair crossing the forehead.
  [4, 10, 2, 3, SKIN_SHADE], [18, 10, 1, 3, SKIN_SHADE],
  [5, 7, 1, 3, HAIR], [17, 7, 1, 2, HAIR],

  // Brows remain distinct from the subdued thin frames.
  [7, 9, 3, 1, '#59433e'], [14, 9, 3, 1, '#59433e'],
  // Two 5x4 lenses: 3x2 skin interiors and a two-pixel bridge on one row.
  [6, 10, 5, 1, GLASS], [6, 11, 1, 2, GLASS],
  [10, 11, 1, 2, GLASS], [7, 13, 3, 1, GLASS],
  [13, 10, 5, 1, GLASS], [13, 11, 1, 2, GLASS],
  [17, 11, 1, 2, GLASS], [14, 13, 3, 1, GLASS],
  [11, 11, 2, 1, GLASS],
  [8, 11, 1, 1, EYE], [15, 11, 1, 1, EYE],
  // Small nose and restrained closed lips embedded in the lower face.
  [12, 13, 1, 2, SKIN_LIT], [11, 15, 2, 1, SKIN_SHADE],
  [10, 17, 4, 1, LIP], [11, 18, 2, 1, '#d29a89'],
]

/** Same mouth position; lower lip stays on the face, above the neck. */
const THO_MOUTH: Px[] = [
  [10, 17, 4, 1, '#79524c'],
  [11, 18, 2, 1, LIP],
]

/** `mouth` is the open-mouth frame drawn over the portrait while a line appears. */
const PORTRAITS: Partial<Record<SpeakerId, { px: Px[]; mouth: Px[] }>> = {
  tho: { px: THO, mouth: THO_MOUTH },
}

export function hasPortrait(speaker: SpeakerId): boolean {
  return speaker in PORTRAITS
}

interface PortraitProps {
  speaker: SpeakerId
  /** Changes on every new line, which restarts the mouth animation. */
  talkKey: string
  /** How many times the mouth opens. */
  talkFlaps: number
}

export function Portrait({ speaker, talkKey, talkFlaps }: PortraitProps) {
  const ui = useLocale().content.text.ui
  const portrait = PORTRAITS[speaker]
  if (!portrait) return null
  return (
    <div className="portrait" title={ui.portrait}>
      <svg viewBox="0 0 24 32" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
        <PixelRects px={portrait.px} />
        <g key={talkKey} className="f-talk" style={{ '--talk': talkFlaps } as CSSProperties}>
          <PixelRects px={portrait.mouth} />
        </g>
      </svg>
      {site.review.showArtworkNotice && <span className="portrait-tag">{ui.portraitTemp}</span>}
    </div>
  )
}
