# Pixel-dark style guide

Status: **variant A "Ember" approved by the owner (2026-12-02) and the default.** `?skin=classic` shows
the look from before the skin and `?skin=b` the Arcane variant; neither is persisted. No extra
ornaments, icons or parallax for now (§11 stays unstarted). The character's outfit follows Ember:
see `docs/handoffs/2026-12-02-ember-outfit.md`.
Scope: the portfolio's UI chrome — top bar, Contact button and panel, dialogue box, choices, project
card. The room scene (`src/art/**`) and every locked reference in
[DESIGN_CONTRACT.md](../DESIGN_CONTRACT.md) are out of scope and unchanged.

Goal: take the *colouring and rendering discipline* of two dark pixel-art roguelikes — Sephiria and
Dungreed — and apply it to a professional portfolio. Inspired style only: no asset, logo, character,
font file or frame sprite from either game is copied. Everything below is described as principles and
re-drawn in code.

## 1. Current site — what to keep

Stack: React 19 + Vite 7 + TypeScript, plain CSS (`src/styles.css`, ~2,250 lines), no animation library.
One page: a pixel-art room drawn as SVG (`src/art/ApartmentScene.tsx`), a visual-novel dialogue box,
choices, and panels (project card, CV, gallery, Quick view) opened from objects in the room.

Keep, because they already match the target look:

- The room itself: hand-placed pixel art, nearest-neighbour sprites, a 1.5 px-per-unit grid.
- Stepped motion everywhere (`steps()` keyframes, two-frame swaps, a stepped iris on load).
- The dark navy base, `color-scheme: dark`, monospace labels, square corners.
- Reduced-motion handling (all animation off, a 150 ms fade kept for new content).
- The recruiter path: Contact and CV one click away in the top bar.

Change (this preview): the UI frames, colour tokens, display type and the one primary action's light.

## 2. Reference dossier

Screenshots inspected directly from each game's Steam store page (official publisher media). Stored
locally for inspection only; not committed and not used as assets.

| visualRefId | game | source | purpose (one question) | observations |
| --- | --- | --- | --- | --- |
| vr-dungreed-town-01 | Dungreed | Steam `753420` ss_0d90ae49… | How does the game treat a daylit scene? | Bright sky is the exception; buildings use dark navy-grey roofs with 1px dark outlines and warm wood mid-tones. Clouds are flat pixel shapes, no gradients. |
| vr-dungreed-boss-02 | Dungreed | Steam `753420` ss_a21021ad… | What carries the light in a dark scene? | Value range is compressed into dark violet-greys (`#1b1a2b` → `#584e6c` cover ~70 % of the frame); the light is spent on a few saturated accents (purple flame, gold coins, red blood) and on large pale effect shapes. Bricks read through 1px darker mortar lines, no dithering. |
| vr-dungreed-stats-03 | Dungreed | Steam `753420` ss_179b4427… | What does a menu frame look like? | Ornamented frames, one hue per category (rust, sea-green, silver, blue, gold) on a near-black interior. Titles in a tall thin pixel font ~2× the body size; values coloured by category; green `+N` for bonuses. Bottom-right box: double 2px outline, pale outer + dark inner. |
| vr-dungreed-ice-04 | Dungreed | Steam `753420` ss_9788d9a9… | How strong is the glow? | Glow is local and small: bullets and torches get a 1–2 tile soft halo, everything else is flat. Night sky is `#201e33` with 2–3px white motes. Health bars: flat red on dark slot, no frame. |
| vr-dungreed-lava-06 | Dungreed | Steam `753420` ss_42e06867… | How does a hot palette stay readable? | Saturated red/orange/yellow background, but platforms keep a dark outline and a lighter top lip (rim light from above). |
| vr-sephiria-sky-01 | Sephiria | Steam `2436940` ss_6dc776bb… | What is the HUD's shape language? | HUD bars: flat red/blue fills with a 2–3px black outline, numbers in a small pixel font sitting inside the bar. Square key-hint badges (`R`, `V`, `C`) with notched corners. |
| vr-sephiria-cave-02 | Sephiria | Steam `2436940` ss_e32a0ae7… | What is the base value of a dungeon? | Warm umber/plum darks (`#1e1824`–`#593e34`); a single torch casts a large soft warm pool; selected objects get a 2px white outline — the "rim" that marks interactivity. |
| vr-sephiria-map-03 | Sephiria | Steam `2436940` ss_b7b90217… | How are labels and tooltips framed? | Title plate: cream fill, dark 2px outline, brown side tabs. Tooltip: dark translucent plum panel, 1px light inner line, yellow title, cream body. Dashed path of cream dashes outlined in black. |
| vr-sephiria-inventory-04 | Sephiria | Steam `2436940` ss_a2039a9c… | What does a full UI panel look like? | Three panel types side by side: plum panel with a 2px pale bevel; teal-edged panel with a dark inset header strip; tooltip with **gold L-shaped corner brackets** on a near-black field. Slot grid: dark navy cells, 2px light corner studs; set items get a mint outline. Text: mint headings, cream body, yellow numbers. |
| vr-sephiria-tree-06 | Sephiria | Steam `2436940` ss_e8747cb6… | How does the game stage a key moment? | Letterbox black bars, a pastel sky, white-blue glowing node cluster — glow is reserved for the one object that matters. |

Inferences that drive the guide (not facts about the games):

1. **Spend light like a budget.** Both games keep 80–90 % of a frame in a narrow dark band and give
   saturated, glowing colour to one or two things that matter. On the portfolio, that is the primary
   action (Contact, Next, the default choice) and the title of the open panel.
2. **Outlines are dark and complete; highlights are one pixel.** A frame is a dark outline plus a 1px
   light line on the side the light comes from (top).
3. **Frames are hue-coded.** One accent per role, consistent everywhere.
4. **Two type sizes.** A tall pixel display face for titles and labels; a small, plain body face.
5. **No dithering in UI.** Both games keep UI fills flat; dithering appears only in terrain.

## 3. Palette tokens

Dark-only (the site sets `color-scheme: dark` and has no light theme). Tokens live in
`src/skins/pixel-dark.css` under `:root[data-skin]`.

Shared ramp (variant A values; B shifts the base 10° toward blue):

| token | A "Ember" | B "Arcane" | role |
| --- | --- | --- | --- |
| `--sk-void` | `#0c0a14` | `#0c0a14` | outlines, deepest shadow |
| `--sk-bg` | `#15121f` | `#11131f` | page and bar background |
| `--sk-panel` | `#1f1a2d` | `#191b2c` | panel fill |
| `--sk-panel-2` | `#2a2340` | `#23263d` | raised fill: chips, links, choices |
| `--sk-bevel` | `#4a3f63` | `#3a4163` | 1px inner top highlight |
| `--sk-line` | `#74669a` | `#5e6a9c` | resting frame line |
| `--sk-text` | `#ece6f5` | `#e6ecf7` | body text |
| `--sk-text-dim` | `#b3a9c9` | `#a7b2cc` | secondary text |
| `--sk-accent` | `#f2b544` gold | `#5fe3a1` mint | primary action, panel title |
| `--sk-accent-ink` | `#1a1208` | `#07160f` | text on an accent fill |
| `--sk-accent-2` | `#ff6a4d` ember | `#6fd3ff` cyan | section labels, live states |
| `--sk-rim` | `#ffd98a` | `#c6fff0` | rim light, hover fill |
| `--sk-glow` | gold @ 45 % | mint @ 40 % | halo colour |

Variant A follows Dungreed's warm torch-and-gold light; variant B follows Sephiria's mint/cyan UI
accents. Both use gold-family or mint-family *only* for interactive or title elements.

### Contrast (WCAG 2.2 AA)

Measured with the WCAG relative-luminance formula (script in the PR description):

| pair | A | B | needs |
| --- | --- | --- | --- |
| text / panel | 13.8 | 14.3 | 4.5 |
| text / panel-2 | 12.2 | 12.5 | 4.5 |
| text-dim / panel | 7.6 | 8.0 | 4.5 |
| text-dim / panel-2 | 6.7 | 7.0 | 4.5 |
| accent / panel | 9.2 | 10.5 | 4.5 |
| accent-2 / panel | 6.0 | 10.1 | 4.5 |
| accent-ink / accent | 10.1 | 11.5 | 4.5 |
| accent-ink / rim (hover) | 13.7 | 16.8 | 4.5 |
| line / panel (UI boundary) | 3.3 | 3.3 | 3.0 |

All pass AA; body and accent text also pass AAA (7:1) except A's ember labels (6.0, large-ish
display text, AA).

## 4. Typography

| use | face | size | notes |
| --- | --- | --- | --- |
| Display: panel title | VT323 | 2.1rem (≈34px) | line-height 1, tracking +0.02em, accent colour + 10px glow |
| Display: name in bar, speaker, section labels, buttons, chips | VT323 | 1.05–1.45rem | VT323 is drawn on a 16px-tall grid; sizes at or above ~17px keep strokes ≥ 1 device px |
| Body: project text, contact links | Be Vietnam Pro (existing) | 0.88rem | unchanged; long-form copy stays a plain sans for reading |
| Dialogue lines | existing monospace stack | 0.9rem | unchanged |

Why VT323: it is open (OFL), self-hosted through `@fontsource/vt323`, and — unlike Press Start 2P,
Silkscreen and Pixelify Sans — it ships a **Vietnamese** subset, so "Hoàng Công Thọ" renders in the
pixel face with correct diacritics. Never set VT323 below 16px or in bold (it has one weight; the
browser would fake bold and smear the pixels).

## 5. Frames and borders

- **Pixel frame** (panels, dialogue, choice menu, Contact panel): 2px `--sk-line` border, then four
  offset 2px `--sk-void` box-shadows (top, bottom, left, right) — this leaves the four corners
  *notched*, like a 9-slice frame, without `border-radius` or images. Then `inset 0 1px 0 --sk-bevel`
  (light from above) and a hard `6px 6px 0` drop shadow (no blur).
- **Project card** adds Sephiria-style **corner brackets**: eight 2px gradient strips form four L
  shapes in `--sk-accent`, plus a 1px `--sk-rim` top line and a faint accent wash on the first 120px.
- **Buttons**: the same notched outline at 2px. The default choice and Contact carry the accent
  border; everything else rests on `--sk-line`.
- No rounded corners anywhere. No gradients on frames except the bar's top-to-bottom darkening.

## 6. Light and glow

- Glow is a **budget of three**: Contact button, Next/default choice, open panel title. Implemented as
  a soft `box-shadow`/`text-shadow` in `--sk-glow` (10–18px), never on body text.
- Hover = the element becomes the light source: fill goes to `--sk-rim`, glow radius 12 → 18px.
- Rim light: a 1px light line on the top edge of lit frames (`--sk-rim` on the project card,
  `--sk-bevel` on resting panels).
- Edge vignette: a radial darkening on the outer ~35 % of the screen only. It is lighting on the
  frame, not on the art; the centre of the room — where the locked references hang — is untouched.

## 7. Background layers

The room is the background and stays as is. Two code-native layers sit above it and below every
control (`z-index: 1`, `pointer-events: none`):

1. `.app::before` — the edge vignette above.
2. `.app::after` — **motes**: twelve 1–3px squares in the two accent tones, drifting upward over
   24 s on `steps(96)` so they move on the pixel grid. One element, drawn with `box-shadow`, no
   JavaScript, no canvas. Hidden under `prefers-reduced-motion`.

A true parallax layer (e.g. distant dungeon silhouettes behind the window) would be new pixel art: see
§11, Codex brief.

## 8. Iconography

Keep the existing 16×16 code-native SVG icons (`ContactIcon.tsx`, `shapeRendering="crispEdges"`).
Rules for any new icon: 16×16 grid, drawn at integer multiples (16/32/48), one colour + optional
1px dark outline, `currentColor` fill so it takes the role colour. Cut-outs must use the surface's
own token (the LinkedIn mark cuts its "in" in `var(--paper)`; the skin maps `--paper` to
`--sk-panel-2` on dark links).

## 9. Motion rules

From the motion skills (Emil Kowalski's design-engineering rules, Apple's fluid-interface talks),
fitted to pixel art:

| element | motion | value | why |
| --- | --- | --- | --- |
| Buttons, choices | press: `translateY(1px)` | instant on `:active`, 120ms `cubic-bezier(0.23,1,0.32,1)` back | one-pixel press reads as a pixel-art button; feedback on pointer-down |
| Hover fill / glow | colour change | none or ≤ 150ms | seen tens of times a visit: no movement |
| Panel open | existing `step-left 160ms steps(4)` | kept | already stepped; under 300ms |
| Dialogue text, choices stagger | existing | kept | — |
| Motes | `translateY` drift | 24s `steps(96)` | decoration, slow, off-grid motion avoided |
| Keyboard actions (1–9, Enter, Esc) | none | — | never animate keyboard-initiated actions |

- Stepped easing (`steps(n)`) for anything that **moves** across the scene; smooth custom ease-out
  only for small press feedback, where a 1px move cannot look off-grid.
- Only `transform` and `opacity` are animated.
- `prefers-reduced-motion: reduce`: the existing global rule removes every animation and transition;
  the skin also hides the motes layer. Glows stay — they are light, not movement.

## 10. Libraries

The site is React but deliberately has **no animation dependency**, and every motion above is a CSS
transition or `steps()` keyframe. Recommendation: **stay plain CSS** for this skin.

If a later phase wants richer effects:

- **Motion** (`motion`, formerly Framer Motion) — only for an interruptible, gesture-driven piece
  (e.g. a draggable gallery). Use `transform` strings for hardware acceleration; respect
  `useReducedMotion()`.
- **Magic UI / React Bits** pieces worth porting as *ideas*, re-written with `steps()` and square
  corners: Particles (as a canvas alternative to the CSS motes if more than ~30 are wanted), Border
  Beam (as a stepped light running around the Contact frame), Text Shimmer → replace with a 2-frame
  stepped highlight. Avoid their default blurred/rounded looks — they read as SaaS, not pixel art.

## 11. Codex brief — new pixel art (not started)

The preview needs **no new image**: every frame, glow and mote is code. If the owner picks a variant
and wants hand-drawn art on top, this is the brief to hand to Codex (project rule: Astra with light
reasoning effort, `gpt-6-astra` / `low`).

| assetId | what | size / grid | palette | notes |
| --- | --- | --- | --- | --- |
| `ui-frame-corner-a` / `-b` | one 9-slice corner ornament for the project card (replaces the CSS brackets) | 12×12 px, 1px outline, exported ×1 and used with `image-rendering: pixelated` | tokens of the chosen variant only | original motif; must not resemble either game's frames |
| `ui-contact-icon-set` | email, GitHub, LinkedIn, CV icons redrawn as one family | 16×16 each | `currentColor` + `--sk-void` outline | brand marks kept recognisable (GitHub, LinkedIn guidelines) |
| `bg-parallax-far` | optional far layer: distant night silhouettes seen through the window | sized to the window glass in scene units | night window palette already in `src/art/palette.ts` | window is unlocked; must not cover locked items; day/night rules in DESIGN_CONTRACT apply |

Each delivered image needs its `assetId`, a capture in the running site (`captureId`), and the
owner's approval on that capture, not on the raw PNG.

## 12. QA captures

`node scripts/capture-skins.mjs [url] [outDir] [current|a|b ...]` — Edge headless, night pinned,
reduced motion on. Produces `<skin>-<home|contact|project>-<desktop|phone>.png` (1440×900 and
390×844). captureIds used in the review page: `cap-<skin>-<state>-<viewport>-<commit>`.
