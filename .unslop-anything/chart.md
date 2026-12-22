# Chart

Stack: React 19, TypeScript, Vite 7, plain CSS
Platforms: web (a site that persuades people to act), desktop and phone
Visits: on

## Top tasks
1. See what Thọ has done: the opening line, then the project choices
2. Get the CV or make contact: the top bar
3. Read everything on one sheet: Quick view

## Users and context
Recruiters and engineers, often from a link on a phone, with a minute to spare.

## Brand
- Color: Ember, dark violet panels with an amber accent (src/skins/pixel-dark.css)
- Type: VT323 for headings and controls, Be Vietnam Pro for reading
- Keep: the pixel room, the swords, the figures and the album (docs/DESIGN_CONTRACT.md); the visual-novel textbox; the cream Quick view

## Accepted
- sparkle-icon (ApartmentScene, Fumo ×2): a plush of a character named Sparkle, not an AI icon. 2026-12-22
- clickable-div (DialogueBox): a shortcut; the Next button inside does the same for keyboard and screen reader. 2026-12-22
- focus-removed (shelf.css): the figure draws a rim round its own shape, and is not a Tab stop. 2026-12-22
- welcome-back (en.ts): "Hi, I'm Thọ." opens a visual novel, and the result follows in the same line. 2026-12-22
- decorative-pulse (styles.css): the room's own art; it stops under reduced motion. 2026-12-22
- tracked-caps-label (detail-list dt, skill-group h3): Ember's section labels, chosen by the owner. 2026-12-22

## Off limits
- The locked art: its identity, place and shape
- Browser Back leaves the site instead of stepping through the story, by design (App.tsx)
