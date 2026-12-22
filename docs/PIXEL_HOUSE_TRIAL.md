# Walkable pixel house: trial of two rooms (2026-12-22)

A prototype for the owner to answer one question: is walking around the house fun, and does it look right?
It lives on its own page (`house.html`), is not linked from the site, and is marked `noindex`. No source file of the home page, Quick
view, Contact or CV changed. It adds no dependency.

## Run and check

- Dev: `npm run dev`, then open `/house.html`. `npm run build` also builds it (`vite.house.config.ts`, files in `dist/house/`).
- One file to double click: `npm run build`, then `py scripts/house/single_file.py OUT.html` (needs Pillow).
- `node --test tests/house.test.ts`: walls, sitting down, Sparkle and her chair, reach.
- `node scripts/verify-house.mjs [URL]`: uses all 15 things by keys and by tap at 1440, 768 and 390 px, repeats two of those
  walks with reduced motion, checks the Tab order, then measures frame rate with a CPU slowed 6 times.

## How it is built

- `src/house/world.ts`: the rules (where he is, what he can reach, what each thing does). No DOM, tested in Node.
- `src/house/draw.ts`: one canvas, one pixel per scene unit, enlarged by whole device pixels only.
- `src/house/House.tsx`: camera, input, the real button over each thing, and the panels reused from the site.
- `src/house/art/`: the baked background and sprite atlas. These PNGs are the source of truth and can be edited by hand.

## Assets

| assetId | What | Made from |
|---|---|---|
| `house-bg` | Both rooms, roof, lawn | The present `ApartmentScene` dumped by `scripts/house/dump-room.mjs`, widened in code; workshop drawn in code |
| `house-tho` | 8 walk, 3 idle, reach, 2 sit frames | One generated walk sheet, reduced to the grid and palette; head replaced with the present figure's own pixels; frames 6 and 7 rebuilt by hand |
| `house-seer` | 4 painting frames, person height | One generated picture based on the site's Grey Seer; brush and miniature redrawn by hand |
| `house-alpha` | 2 idle frames, person height | The site's own Alpha Legion sprite source, reduced to the grid |
| `house-dolls`, `house-ball`, `house-walkers`, `house-suns` | Sparkle, Sparxie, Master Ball, zombie, slime, suns | The site's own pixels |
| `house-minis` | 5 grey miniatures and their painted versions | Drawn in code |

Two generated pictures were used, out of ten allowed. The masters and the conversion scripts are working files on the
owner's machine (`D:/portfolio_house/work`), not in git, like the site's other HD sources.

References looked at: `vr-house-target-01` (`house2d_cast.png`: composition, light and mood only; its knight is not the look of
Alpha Legion) and `vr-house-home-01` (the present room at night). Renders inspected on 2026-12-22, not kept in git:
`cap-house-study-1440`, `cap-house-workshop-1440`, `cap-house-study-390`, `cap-house-workshop-390`, `cap-house-doorway-390`,
`cap-house-lights-out-1440`, `cap-house-reactions-1440`, `cap-house-panels-1440`, `cap-house-panels-390`.

## Known rough points

- The framed swords and the two small cabinet figures keep their place and identity, but one pixel per scene unit makes them
  noisier than on the home page. The brass plate has no lettering at this size.
- Sitting down has two in-between frames, so it reads as a quick dip.
- An upright phone shows part of a room (about 165 units), never two halves; the camera follows him through the rest of it.
- The Sun-shroom, the books and the games cannot be used yet.
- With reduced motion nothing passes the window, as on the home page.
- Not tested: real phones, a screen reader, Safari and Firefox.
