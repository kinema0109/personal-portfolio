# Walkable pixel house (trial)

A prototype on its own page (`house.html`): not linked from the site, `noindex`, no new dependency. No source file of the home page,
Quick view, Contact or CV is touched. Two floors, stairs, a garden and seven rooms.

**State.** The look was approved on 2026-12-22 with one picture of the workshop, `tests/fixtures/house-workshop.png`; the running house shows
exactly that picture, alive. The workshop is finished. Garden, study, hall, landing, gallery and library are empty shells in the same hand.

## Run and check

- Dev: `npm run dev`, then `/house.html`. `npm run build` also builds it (`vite.house.config.ts`, files in `dist/house/`).
- One file to double click: `npm run build`, then `py scripts/house/single_file.py OUT.html`.
- `py scripts/house/workshop.py`: the workshop's script still draws the approved picture (0 pixels differ).
- `node scripts/house/same-picture.mjs [URL]`: so does the running page, with reduced motion.
- `node --test tests/house.test.ts`: every room to every other by tap and by keys, a change of mind anywhere on the stairs, ends of the floors.
- `node scripts/house/foot-drift.mjs`: from the drawn pixels, how far the planted shoe drifts on the floor (limit 1) and is off its tread (limit 2).
- `node scripts/verify-house.mjs [URL] [WORDS]`: the real page by keys and by tap at 1440, 768 and 390 px, with and without reduced motion, then
  the frame rate with a CPU slowed 6 times. The page's clock runs three times as fast, except for one walk and the frame rate.

The browser checks need `npm install --no-save --package-lock=false playwright`. The Python scripts need Pillow and numpy, and `node` for the plan.

## The hand

No image generator is used for this house: every picture is drawn by code at one pixel a unit. `scripts/house/hand.py` is the library.

- **One place per colour.** `MAT` in `hand.py` names every colour by material, `RAMP` holds the light steps of the surfaces that carry light. A room
  may add colours of its own in its module. The characters' colours stand beside their grids in `figures.py`, `probe.py`, `minis2.py`. The few colours
  the page needs itself are written to `src/house/art/colours.json` by `shell.py`. Labels and buttons have theirs at the top of `house.css`.
- Flat rectangles, two or three tones a material. No texture, grain, gradient or soft glow. Furniture has no outline; characters have (`OUTLINE`).
- The wall is one colour with a dot every 12 units. Large calm areas are wanted.
- Light starts at a lamp that can be seen: `Lamp` gives four flat steps on wall and level tops, shadows fall away from it, `compose` puts it together.
  Lamp off is the same picture composed without it; there is no veil over the room.
- Everyone who stands has a contact shadow (`contact`). A character in a lamp's cone has a lighter edge towards the bulb (`figure`).

## How it is built

| File | What |
|---|---|
| `src/house/layout.ts` | The plan: rooms (id, lane, x, width), the flight, how far he may walk. The Python scripts read it too |
| `src/house/world.ts` | The rules, without DOM: walking, stairs, using things, which light falls on him |
| `src/house/draw.ts` | One canvas, one pixel per unit, enlarged by whole device pixels only |
| `src/house/House.tsx` | Camera, input, the real button over each thing |
| `src/house/rooms/<id>/` | One room, see below |
| `scripts/house/shell.py` | Every room without a module as an empty shell, the stairs, roof, night, lawn |
| `scripts/house/export.py` | A room module into the files the page loads |
| `scripts/house/tho.py` | All frames of Thọ from the approved figure |
| `scripts/house/figures.py` | Thọ and the Grey Seer as grids, and the Seer's poses |

After a change in `layout.ts` or `hand.py` run `py scripts/house/shell.py`, then `py scripts/house/export.py` with every finished room; after a
change of the flight or of his grid `py scripts/house/tho.py`. Never edit their PNGs by hand.

**Measures.** A storey is 264 rows. In a room's picture, from its top: `0-5` dark gap, `6-19` beam, `20-193` wall, `194-199` skirting, `200` line,
`201-254` floor, `255-261` floor edge, `262` line; on the ground floor also `263-286` stone and `287-299` grass. His soles stand on row 230, he is 71 high
and 25 wide. The whole house is 564 rows.

| Room | Floor | World x | Width | `AT` |
|---|---|---|---|---|
| `garden` | ground, open air | 0 | 360 | -1100 |
| `study` | ground | 360 | 500 | -740 |
| `hall` (stairs) | ground | 860 | 240 | -240 |
| `workshop` | ground | 1100 | 480 | 0 |
| `gallery` | upper | 360 | 500 | -740 |
| `landing` | upper | 860 | 240 | -240 |
| `library` | upper | 1100 | 480 | 0 |

- **Stairs.** 24 risers of 11, treads of 9, rising to the left; the middle of tread `n` is at hall x `219 - 9n`, its row is `230 - 11n`. `stairs.png` (flight
  and stair well) and `stairs-front.png` (rails) lie over the pictures of hall and landing, so those two rooms never draw them. The well is cut out of the upper
  floor from hall x 12 to 120, rows 231 to 283: the landing must put nothing there. In the hall he passes in front of the flight; on the flight and on the
  landing he is behind the rails. Let go of the arrow and he finishes his step and rests with both shoes on treads.
- **Camera.** One storey fills 1440 x 900 at 3 device pixels a unit and 1920 x 1080 at 4. The page opens on the whole workshop where the screen can hold it, and
  follows him once he walks. "Whole house" and Z halve the scale. An upright phone starts in the near view. With reduced motion the camera cuts.
- **Thọ.** 12 frames in `tho.png`, 120 in `climb.png` (one per unit of floor, six groups of nine for each direction, and twelve at rest). His head is the approved one in every
  frame, pixel for pixel; only the blink changes four pixels behind the glasses. `tho.png` holds him three times: as he is and in light levels 1 and 2.
- **Way in.** The study's outer wall is open under a lintel: a module for the study calls `doorway(q)` instead of `posts`. The porch in front of it is the garden's.
- **Light on him.** At load `draw.ts` works out, for every lamp, frame and six units of distance, which pixels of his edge face the bulb. In the cone they take
  level 2, in its last tenth level 1, outside nothing. Facing left he is mirrored and the distance with him, so the light stays on the right side.
- **Reduced motion.** The clock of all pictures stands at 0, and at 0 every room must look as approved.

## How a room module becomes a room in the house

A module is one file named like the room, `scripts/house/<id>.py`; `workshop.py` is the model. It has `W`, `AT` (table above), `back(on)` and `picture(on)`.

1. **Copy** the module to `scripts/house/`. Its own helpers go beside it. From now on `shell.py` leaves that room alone.
2. **Name what moves.** What moves must not be in `back()`. Add `MOVES = {'name': function(q, on)}`: each function draws one thing in one pose on the room `q`,
   with the lamp on or off. Several poses of a thing are several names (`seer`, `seerDab`). A thing with a switch or a label that is part of `back()` also gets
   an entry, only for its rim (`lamp`).
3. **Optional names the exporter knows.** `LAMP`: the lamp that can be switched and lights him. `LEADS`: data leads as `[(points, seed)]`, beginning at the pylon;
   `back()` draws them with `lead`, `picture()` adds `packets`, the page lets the packets run.
4. **Export**: `py scripts/house/export.py <id>`. It checks `W` and `AT` against the plan and writes to `src/house/rooms/<id>/`:

   | File | What |
   |---|---|
   | `piece.png` | `back(False)`; an upper room is cut at row 264; the colour `#161a2c` becomes transparent (the garden's sky) |
   | `light.png`, `light.json` | the pixels `back(True)` changes; the lamp's bulb and opening |
   | `sprites.png`, `sprites.json` | every pose: `{ "name": [atlasX, atlasY, w, h, x, y] }`; `name.lit` where the lamp changes it |
   | `leads.json` | the visible pixels of the leads, `[step, x, y]` |

5. **`look.ts`**: import those files into a `Look`. A room without anything moving is `{ piece }`. `light.by` is the id of the lamp in `things.ts`.
   `draw(pen)` places the sprites every frame, back to front: `pen.put(name, dx, dy)`, or `pen.thing(id, name)` for something that gets a rim when pointed at.
   The page picks `.lit` by itself. Time only comes from `pen.t`; `pen.since(id)` is the time since a thing was used, `pen.on(id)` whether it is on.
6. **`things.ts`**: one entry per thing he can use, from the module's `THINGS`:
   `id` (unique in the house), `label`, `box` [x, y, w, h] round the art and inside the room, `at` (where he stands), `face` (1 right, -1 left), and `say` for a
   line the owner has approved. A thing used once is off, twice on again. `at` must lie between world x 16 and 1552 on the ground, 388 and 1552 upstairs.
7. **Check**: `node --test tests/house.test.ts`, `node scripts/verify-house.mjs`, and look at the room with the lamp on and off, with him in front of it.

All seven rooms are already listed in `rooms/things.ts` and `rooms/looks.ts`, so finishing a room touches only its own module and folder.
Nothing stands in front of the lane: he is always drawn over the room. Two rooms share one post, the left post of the right-hand room.

## Assets

| assetId | What | Made by |
|---|---|---|
| `house-workshop` | Workshop: piece, light, sprites, leads | `workshop.py`, `export.py` |
| `house-shells`, `house-stairs`, `house-roof`, `house-night` | Shells, stairs, roof, sky, city, lawn | `shell.py` |
| `house-tho`, `house-tho-climb` | Thọ | `tho.py` from `THO` in `figures.py` |
| `house-seer` | The Grey Seer, seven poses | `seer_pose` in `figures.py` from `SEER` |
| `house-robot`, `house-minis` | The pylon's worker, painted and grey figures | `probe.py`, `minis2.py` |

## Known limits

- On the stairs he takes no lamp light, because neither hall nor landing has a lamp yet (`shortcut` in `draw.ts`).
- From the garden to the library is a walk of about half a minute.
- The robot, the printer, the rack, the boxes, the cabinet and the laptop cannot be used yet.
- Not tested: real phones, a screen reader, Safari and Firefox.
