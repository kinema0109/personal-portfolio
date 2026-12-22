# Walkable pixel house (trial)

A prototype on its own page (`house.html`): not linked from the site, `noindex`, no new dependency. No source file of the home page,
Quick view, Contact or CV changed. Since 2026-12-22 it is the whole house: two floors, stairs, a garden and seven rooms.

**State of the art.** On 2026-12-22 the owner found the style B art too machine-made, first of all in its colours. The art direction will change;
the house, its order and this code stay. Until then everything drawn by code is a plain flat shape. Only the bookcase end of the study and the
left half of the workshop still show the first pilot's picture, so their colours do not match the shells.

## Run and check

- Dev: `npm run dev`, then `/house.html`. `npm run build` also builds it (`vite.house.config.ts`, files in `dist/house/`).
- One file to double click: `npm run build`, then `py scripts/house/single_file.py OUT.html`.
- `node --test tests/house.test.ts`: every room to every other by tap and by keys, a change of mind anywhere on the stairs, ends of the floors.
- `node scripts/house/foot-drift.mjs`: from the drawn pixels, how far the planted shoe drifts on the floor (limit 1) and is off its tread (limit 2).
- `node scripts/verify-house.mjs [URL] [WORDS]`: the real page by keys and by tap at 1440, 768 and 390 px, with and without reduced motion, then
  the frame rate with a CPU slowed 6 times. The page's clock runs three times as fast, except for one walk and the frame rate.

## How it is built

| File in `src/house/` | What |
|---|---|
| `layout.ts` | The plan: rooms (id, lane, x, width), the stairs, how far he may walk |
| `palette.ts` | Every colour of the code and the shells, named by material |
| `world.ts` | The rules, without DOM: walking, stairs, using things |
| `draw.ts` | One canvas, one pixel per unit, enlarged by whole device pixels only |
| `House.tsx` | Camera, input, the real button over each thing |
| `rooms/<id>/` | One room, see below |

After a change in `layout.ts` or `palette.ts` run `py scripts/house/shell.py`. It redraws every `shell.png`, `art/night.png`, `art/roof.png` and
`art/stairs-front.png`. Never edit those by hand. Thọ, the residents and the finished pieces keep their colours in their own PNGs.

- **Stairs.** 19 risers of 11 units (the first 9), treads 9 deep, rising to the left. The lane passes in front. On the flight he is drawn behind
  `stairs-front.png`: the rails, the upper floor and the ceiling. Let go of the arrow and he finishes his step.
- **Climbing.** `art/climb.png` has one frame per unit of floor. Head, jacket and arms are the walk frames' own; the legs are the same limbs bent to the
  treads, because the walk's two shoes stand up to 20 units apart on one level and cannot meet steps of 9 by 11.
- **Camera.** One storey fills 1440 x 900. The button "Whole house" and Z halve the scale. An upright phone starts in the near view too: he is
  readable there, while the whole view is mostly sky and lawn; it stays one tap away. With reduced motion the camera cuts.

## What one finished room delivers

A room is one folder. Finishing it touches only `src/house/rooms/<id>/`, so several rooms can be made at the same time. All seven are already
listed in `rooms/things.ts` and `rooms/looks.ts`. All positions count in units from the room's own top left corner.

| Room | Floor | World x | Width |
|---|---|---|---|
| `garden` | ground | 0-336 | 336 |
| `study` | ground | 336-780 | 444 |
| `hall` (stairs, drawn by code) | ground | 780-980 | 200 |
| `workshop` | ground | 980-1413 | 433 |
| `gallery` | upper | 336-780 | 444 |
| `landing` (drawn by code) | upper | 780-980 | 200 |
| `library` | upper | 980-1413 | 433 |

1. **Background**, `piece.png`: the room at 1:1 without anything that moves, without its residents and with switchable lamps off. As wide as the
   room and 207 high, or narrower and placed with an x; the shell shows wherever it does not reach. Anything outside the room is clipped.
2. **Light layer** (only for a lamp that can be switched), `light.png`: the pixels the lamp changes, opaque, the rest transparent.
3. **Sprites**, `sprites.png` and `sprites.json`: `{ "name": [atlasX, atlasY, w, h, x, y] }`; x, y is where the sprite's corner stands in the room.
4. **`look.ts`**: `layers` in drawing order with `shell.png` first; `light: { src, x, y, by }`, where `by` is the id of the lamp; `sprites`; and
   `draw(pen)`, which places the sprites every frame. `pen.thing(id, sprite)` gives the outline when pointed at, `pen.t` stands still with reduced
   motion, `pen.since(id)` is the time since a thing was used, `pen.on(id)` whether it is on. Copy `rooms/workshop/look.ts`.
5. **`things.ts`**: one entry per thing he can use:
   `id` (unique in the house), `label`, `box` [x, y, w, h] round the art and inside the room, `at` (where he stands), `face` (1 right, -1 left),
   `say` and `sayAt` for a line. A thing used once is off, twice on again.

What a picture must respect:

- Rows: 0-4 course, 5-19 ceiling beam, 20-165 wall, 166-181 skirting, 182-200 floor, 201-206 floor edge. His shoes stand on row 186, he is 71 high.
- Nothing stands in front of the lane: he is always drawn over the room.
- The house draws over the pictures: the posts at world x 763-775 and 963-975 on both floors, the right outer wall at 1400-1412, the upper left one at
  323-335, the eaves on the upper rooms' rows 0-5. So the last 17 units of study and gallery and the last 13 of workshop and library are covered.
- He walks no further than world x 16 and 1384 on the ground, 352 and 1384 upstairs; `at` must lie between them.
- The garden is transparent where the sky shall show. It draws its own outer wall (x 323-335) with an opening at least from row 100 down.
- The gallery and library sketches are 360 wide, their rooms 444 and 433: a picture either fills the room or leaves the rest to the shell.
- The pilot's rug lost its left end to the stair hall; its fringe now begins at workshop x 1.

Not there yet, because no finished room needs it: sitting down, the site's panels and picking things up. They are in commit `20ae7d5`; the study brings
them back in `world.ts` and `House.tsx`, which only that room's worker should touch.

## Assets

| assetId | What | Made from |
|---|---|---|
| `house-shells`, `house-stairs`, `house-roof`, `house-night` | Shells, stairs, roof, ground and sky | `scripts/house/shell.py`, flat shapes |
| `house-b-tho`, `house-b-tho-climb` | idle, walk, reach; 108 climb frames; 16 colours | Pilot frames; the raised corner of his mouth is back (one pixel a frame) |
| `house-b-seer`, `house-b-sparxie`, `house-b-lamp` | Residents and lamp | Pilot, unchanged |
| `house-b-bg`, `house-b-glow` | `piece.png` of study and workshop, `light.png` | Pilot, cut between post and window |

## Known rough points

- The pilot's two pieces end in hard cuts. Facing left he is mirrored, so his light side flips. The figures do not take the lamp's light.
- From the garden to the library is a walk of about half a minute at his present pace.
- In the whole view of a 1440 x 900 screen only the lowest rows of the roof fit.
- Not tested: real phones, a screen reader, Safari and Firefox.
