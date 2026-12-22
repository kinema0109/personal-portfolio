# Walkable pixel house: the workshop in style B (2026-12-22)

A prototype for the owner to answer one question: does the picture chosen as style B still work when it moves?
It lives on its own page (`house.html`), is not linked from the site, and is marked `noindex`. No source file of the home page, Quick
view, Contact or CV changed. It adds no dependency.

The page shows one finished part, 360 x 225 units: the left end of the workshop. The first trial (both rooms, 15 usable things,
sitting at the PC, the site's panels) is commit `20ae7d5`; its study rules and the rest of the workshop come back from there
when they are drawn in this style.

## Run and check

- Dev: `npm run dev`, then open `/house.html`. `npm run build` also builds it (`vite.house.config.ts`, files in `dist/house/`).
- One file to double click: `npm run build`, then `py scripts/house/single_file.py OUT.html`.
- `node --test tests/house.test.ts`: edges, reach, the lamp, the walk frames.
- `node scripts/house/foot-drift.mjs`: how far the planted shoe drifts while he walks, from the atlas pixels (limit 1 unit).
- `node scripts/verify-house.mjs [URL]`: uses all 3 things by keys and by tap at 1440, 768 and 390 px, two of those walks again with
  reduced motion, checks the Tab order and that nothing but plain night colour lies beside the part, then measures frame rate
  with a CPU slowed 6 times.

## How it is built

- `src/house/world.ts`: the rules (where he is, what he can reach, what each thing does). No DOM, tested in Node.
- `src/house/draw.ts`: one canvas, one pixel per scene unit, enlarged by whole device pixels only.
- `src/house/House.tsx`: camera, input and the real button over each thing.
- `src/house/art/`: the room, the lamp's light and the sprite atlas. These PNGs are the source of truth and can be edited by hand.

The walk has 8 drawn frames, 5 units of floor each. Within a frame his body moves on by single units, so `lean` slides the rows of his legs
back by up to 2 units and the planted shoe stays where it is.

## Assets

The look comes from `approved_b.png` (`visualRefId` `vr-house-style-b`, SHA-256 in `DESIGN_CONTRACT.md`), sampled to one colour per unit.
No image model was used in this round.

| assetId | What | Made from |
|---|---|---|
| `house-b-bg` (`workshop-bg.png`) | The room with the lamp off | Redrawn at 1:1 over the sample; grain clusters from the sample, lines, rug and wall behind the figures by hand |
| `house-b-glow` (`workshop-glow.png`) | The lamp's light on the wall and bench | Same, as a layer of its own |
| `house-b-tho` | idle, breath, blink, reach, 8 walk frames; 16 colours | Sampled figure, face corrected by hand; head and jacket keep their pixels, arms slide, legs redrawn per frame |
| `house-b-seer` | 4 painting frames; 16 colours | Every sampled pixel mapped to the tones of its own material (six for the robe); eye, horns, medallion face, hem notches, brush and miniature redrawn after the site's Seer |
| `house-b-sparxie` | 1 sprite, climbs; 12 colours | Drawn by hand from the site's own Sparxie |
| `house-b-lamp` | on and off; 9 colours | Drawn over the sample |

On the shelf the two painted figures and the Master Ball are the first trial's pixels, unchanged. The Seer figure stands 2 units further
right, so the edge does not cut it. Book and game spines follow the site's order and colours.

The right edge cuts the shelves, the bench, the third grey figure, the fifth paint pot and the large green box, as in the picture.
Removed: the empty plate above the Seer. The holes in his robe are left out, because they cannot be read at 1x.

Renders inspected on 2026-12-22, not kept in git: `cap-house-b-1440`, `cap-house-b-1440-dark`, `cap-house-b-1440-sparxie`,
`cap-house-b-1920`, `cap-house-b-768`, `cap-house-b-390`, `cap-house-b-walk-right`, `cap-house-b-walk-left`.

## Known rough points

- Facing left he is mirrored, so his light side flips with him.
- The figures do not take the lamp's light; with the lamp off, one flat shade covers the whole room.
- The two small painted figures keep their old pixels and are noisier than everything round them.
- Shelves and bench stop at the edge of the part; a wide screen shows plain night beside them.
- Not tested: real phones, a screen reader, Safari and Firefox.
