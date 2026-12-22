# Walkable pixel house (trial)

A prototype on its own page (`house.html`): not linked from the site, `noindex`, no new dependency. It shows the site's own components in dialogs;
of their source files only `GalleryPanel` is touched (an optional `start` picture). Two floors, stairs, a garden and seven rooms.

**State.** The look was approved on 2026-12-22 with one picture of the workshop and one of its X-ray, `tests/fixtures/house-workshop.png` and
`house-workshop-xray.png`; the running house shows exactly those pictures, alive. In both, the signs of the cabinet were redrawn afterwards (five boxes of 7 x 6 at
415,161 / 415,178 / 441,178 / 415,195 / 441,195). All seven rooms are furnished and in use: what has a button answers visibly, and opens the site's own page where it stands for one. The other
six have their pictures in `tests/fixtures/house-<room>.png`, and the page shows those too.

## Run and check

- Dev: `npm run dev`, then `/house.html`. `npm run build` also builds it (`vite.house.config.ts`, files in `dist/house/`).
- One file to double click: `py scripts/house/single_file.py OUT.html`. It builds for itself, with the Seer's panel inside instead of loaded later. The album's pictures and the CV are copied into `gallery/` and `cv/` beside
  it; move them together.
- `py scripts/house/workshop.py`: the workshop's script still draws the approved picture (0 pixels differ).
- `node scripts/house/same-picture.mjs [URL]`: so does the running page, with reduced motion, for all seven rooms and the workshop's X-ray. What a fixture leaves
  transparent is not compared: the garden's sky, stairs and rails, the study's doorway, the eaves over the upper rooms (rows 0-5), one 4-pixel packet on the study's lead, and
  on the landing Thọ himself, whose lit edge follows the page's rule and not the picture's.
- `node --test tests/house.test.ts`: every room to every other by tap and by keys, a change of mind anywhere on the stairs, ends of the floors,
  things used from the stairs, the whole house on six screens. `node --test tests/robot.test.ts`: the six functions, unknown names, everything a thing can open.
  `node --test "tests/seer-*.test.ts"`: see "The Seer guesses".
  `node --test tests/looks.test.ts`: every thing answers and gets a rim, every sprite named exists, whole pixels, and nothing moves with reduced motion.
- `node scripts/house/foot-drift.mjs`: from the drawn pixels, how far the planted shoe drifts on the floor (limit 1) and is off its tread (limit 2).
- `node scripts/verify-house.mjs [URL] [WORDS]`: the real page by keys and by tap at 1440 x 900, 768 x 1024 and 390 x 664 (an iPhone 14 with Safari's bars), with and without reduced motion: every room and back, the
  stairs, every thing and what it opens, the robot's requests, the X-ray, the Seer's panel; then the frame rate with a CPU slowed 6 times. WORDS runs only the parts whose name holds them:
  `walks` is all but the frame rate, `frames` the frame rate alone, `library` one room, `seer` his panel. The walks run two at a time on a fast clock and paint nothing, about seven minutes in all; one walk, the
  Seer's panel and the frame rate run as a visitor sees them. The two panels are also checked at 375 x 548 and 390 x 844, the Seer's at seven more sizes. Measure the frame rate alone and on the built page (`npx vite preview`), never on the dev server.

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
- **The dark rule.** A room with a switchable lamp calls `compose(..., dark_room=not on)`: every colour goes one flat step down (`dim`, to 70-76 %), except what shines
  by itself. Whatever shines is drawn while `q.hot` is set: the window's glass and its patch on the floor, screens, lights, the pylon and its glow, packets.
  `figure(..., dark_room=...)` does the same for a character, with `shine` naming the colours of its grid that stay. Thọ takes the dark version between the room's two edges.
  Out of doors is never darkened: not the garden, and not the stone and grass below a room's floor.
- **The X-ray.** `xray` in `hand.py`: ten blues by brightness. The page recolours every loaded picture once with the same rule. What is running keeps its colours
  and is drawn on top, through furniture and people: the leads by themselves, the rest by the room (see `running` below).
- Everyone who stands has a contact shadow (`contact`). A character in a lamp's cone has a lighter edge towards the bulb (`figure`).

## How it is built

| File | What |
|---|---|
| `src/house/layout.ts` | The plan: rooms (id, lane, x, width), the flight, how far he may walk. The Python scripts read it too |
| `src/house/world.ts` | The rules, without DOM: walking, stairs, using things, which light falls on him |
| `src/house/camera.ts` | How large the house is shown and from where, on every screen; without DOM |
| `src/house/draw.ts` | One canvas of whole pixels per unit, and the same as a blueprint |
| `src/house/House.tsx` | The frame loop, input, the real button over each thing |
| `src/house/pages.ts`, `Paper.tsx` | What a thing opens; the site's own pages in a dialog |
| `src/house/robot.ts`, `RobotPanel.tsx` | The robot's six functions, its requests and its log; the panel |
| `src/house/seer/` | The Seer's panel, his eyes and his network, see "The Seer guesses" |
| `src/house/Numbers.tsx`, `build.ts` | The X-ray's numbers; commit and day of the build, put in by `vite.house.config.ts` |
| `src/house/rooms/<id>/` | One room, see below. `study/sun.ts` (the suns that fly to him) and `hall/history.ts` (the packet's way up the wall) serve two rooms each |
| `scripts/house/<id>.py` | One module a room |
| `scripts/house/home_parts.py`, `bits.py` | Furniture and small things that several modules draw |
| `scripts/house/shell.py` | The stairs, roof, night, lawn; a room without a module as an empty shell |
| `scripts/house/export.py` | A room module into the files the page loads |
| `scripts/house/tho.py` | All frames of Thọ from the approved figure |
| `scripts/house/figures.py` | Thọ and the Grey Seer as grids, and the Seer's poses |
| `scripts/house/export_seer.py` | The panel's pictures, from `seer_poses.py` and `seer_scene.py` |
| `scripts/house/seer/` | How his network was trained: README, results, scripts |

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
  and stair well) and `stairs-front.png` (rails) lie over the pictures of hall and landing, so those two rooms never draw them. Each of the two files holds a second copy below the first: the landing's
  part with its lamp off. The well is cut out of the upper
  floor from hall x 12 to 120, rows 231 to 283: the landing must put nothing there. In the hall he passes in front of the flight; on the flight and on the
  landing he is behind the rails. Let go of the arrow and he finishes his step and rests with both shoes on treads.
- **Camera.** One storey fills 1440 x 900 at 3 device pixels a unit and 1920 x 1080 at 4. The page opens on the whole workshop where the screen can hold it, and
  follows him once he walks. It ends on the right with the outer edge of the last post (world x 1580). With reduced motion it cuts between fixed views that overlap
  by 96 units, so what he stands at is in view with him. While the robot's panel is open, robot and cabinet stay in view above it.
- **The robot's panel on an upright phone.** Below 360 px of room (`panelRoom`) it shows the requests and the note without an empty answer box; with the first answer the requests become one row to
  swipe, the note leaves, and the answer has the rest, never less than 80 px.
- **Whole house** (button, Z): world x 260 to 1592 and both floors, always. A unit is a whole number of device pixels where that fills the screen to 85 %;
  elsewhere the canvas is drawn at the next whole number up and shrunk smoothly. Below 0.75 CSS px a unit it is a map: no buttons over the things,
  a tap on a room sends him there and brings the near view back.
- **Thọ.** 20 frames in `tho.png`, eight of them his run, 120 in `climb.png` (one per unit of floor, six groups of nine for each direction, and twelve at rest). His head is the approved one in every
  frame, pixel for pixel; only the blink changes four pixels behind the glasses. Both files hold him four times: as he is, in light levels 1 and 2, and in the dark.
- **Way in.** The study's outer wall is open under a lintel: a module for the study calls `doorway(q)` instead of `posts`. The porch in front of it is the garden's.
- **Light on him.** `draw.ts` works out, when it is first needed, which pixels of his edge face the bulb: on the floor for every six units of distance, on the stairs for every
  place. In the cone they take level 2, in its last tenth level 1, outside nothing. Facing left he is mirrored and the distance with him, so the light stays on the right side.
- **Reduced motion.** The clock of all pictures stands at 0, and at 0 every room must look as approved.

## The robot

`robot.ts` holds six typed functions over `src/content/` and the house's own things. No AI model is called. An unknown name gives an empty result, never an exception.

| Function | Drawer and sign | Result | Then |
|---|---|---|---|
| `find_projects({ skill })` | top left, folder | projects that used it, with their case studies | each opens its page |
| `open_case({ id })` | top right, sheet with lines; the one that stands open | the case study | it opens |
| `list_skills({ group })` | middle left, bars | skills with the projects that used them | |
| `get_cv()` | middle right, sheet with a head | the CV | it opens |
| `contact()` | bottom left, envelope | email, GitHub, LinkedIn | three links |
| `find_thing({ name })` | bottom right, map pin | the first thing by the name before the colon of its label, with its room and floor | he walks there |

`REQUESTS` are the six buttons. "Show me the MCP server" makes two calls, the second from the result of the first. The log shows the real call, the real result and the time of the
function alone. The flight (`TRIP`, `rooms/workshop/flight.ts`) is staging of 1.15 s: another press skips it, reduced motion leaves it out.

## The rooms

Every thing answers; *opens* is what follows. The four lamps switch their room's light, on him too. Plants, swords, figures, books in between, shoes and umbrella are picture and have no button.

| Room | Things that answer | What opens | Moves by itself |
|---|---|---|---|
| garden | the neighbour ducks behind the fence, a sunflower gives a sun that flies to Thọ, the slime jumps, the mailbox flag, the parcel | contact; the project on the parcel | the neighbour sways and blinks, a sunflower nods, the slime wanders |
| study | sunflower and sunshroom give suns, the fan turns, album leaf, laptop types a line, drawer, lamp, pylon | album, projects, CV, X-ray | cursor, tower's two colours, packets, the crystal |
| hall | the stairs; four plaques and six branches light up | plaques the CV, branches their project | a packet climbs the history |
| landing | the stairs, NOW's ring closes and opens, router, lamp | the CV | the packet arrives, three dots, the router's lights |
| workshop | see "The robot" and `rooms/workshop/` | cases, projects, the robot, the Seer's panel, X-ray | the Seer paints, robot, cabinet, packets |
| gallery | each picture's lamp brightens, the mushroom opens one eye, the slime on the TV jumps | the album at that picture | the Z of the sleeper, the slime |
| library | terminal types a line, a volume comes out of its row, lamp | projects; the volume's project | cursor |

**Things on the stairs.** A thing with `tread` (1 to 23) in place of `at` is used from that step: he walks onto it and stays there. Under a plaque or beside a branch he hides neither. From the
stairs he answers standing, without the hand stretched out. The first plaque (2018) hangs beside the foot and is used from the floor. The four branches of 2025 have their buttons side by side, each on
a part of its own branch.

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
   | `leads.json` | the pixels of the leads, `[step, x, y]`, with a fourth number 1 where something hides them (only the X-ray shows those) |

5. **`look.ts`**: import those files into a `Look`. A room without anything moving is `{ piece }`. `light.by` is the id of the lamp in `things.ts`.
   `draw(pen)` places the sprites every frame, back to front: `pen.put(name, dx, dy)`, or `pen.thing(id, name)` for something that gets a rim when pointed at.
   The page picks `.lit` by itself. Time only comes from `pen.t`; `pen.since(id)` is the time since a thing was used, `pen.on(id)` whether it is on.
   `pen.answer(id)` is `since` for a movement in answer, Infinity with reduced motion; an answer that is not a movement (light, a face) uses `since`, so it is there with reduced motion too. A thing of several sprites calls `pen.rim(id, name)` for each before it draws any.
   `over(pen)`, optional: what flies in front of him and past the room's edge. `pen.man` is the middle of his chest from the room's corner, `pen.warm(alpha)` a warm flash over him.
   `running(pen)`, optional: what keeps its colours in the X-ray, drawn once more on top. Leave it out if nothing in the room is running. Such a sprite must be drawn in its own colours
   (`in_colour` in `workshop.py`); what `running` draws whole can be left out of `draw` while `pen.blue`.
6. **`things.ts`**: one entry per thing he can use, from the module's `THINGS`:
   `id` (unique in the house), `label`, `box` [x, y, w, h] round the art and inside the room, `at` (where he stands) or, in the hall, `tread` (the step he stands on), `face` (1 right, -1 left), and `say` for a
   line the owner has approved. A thing used once is off, twice on again.
   `opens`: a page of the site or a panel, 0.45 s after his hand has reached the thing, so that it can answer with a small movement first. Values: a project id, a case study id,
   `projects`, `gallery` (with `picture`, the `file` of the picture it starts with), `cv`, `contact`, `seer`, `robot`, `xray`. `cbpo`, `singlekey`, `yokara` and `suzu` name both a project and a case
   study: alone they open the project, `case:suzu` opens the case study. A label that names a case takes its title from `cases[id].title`, never typed again. `at` must lie between world x 16 and 1552 on the ground, 388 and 1552 upstairs.
7. **Check**: `node --test tests/house.test.ts`, `node scripts/verify-house.mjs`, and look at the room with the lamp on and off, with him in front of it.

All seven rooms are listed in `rooms/things.ts` and `rooms/looks.ts`, so a change to a room touches only its own module and folder.
Nothing stands in front of the lane: he is always drawn over the room. Two rooms share one post, the left post of the right-hand room.

## The Seer guesses

`Grey Seer: Draw for him` in the workshop opens a panel: the visitor draws on his easel by mouse, finger or pen, and he says what it is while the line grows. `Draw one for me` draws one of sixty drawings
of the data set for everyone who does not want to. A small neural network does it, in the visitor's browser: 20 words, 35,464 weights of 8 bits, no library, no worker, nothing is sent.

| File in `src/house/seer/` | What |
|---|---|
| `SeerPanel.tsx`, `seer.css` | The dialog: sheet, pointer, bars, his picture |
| `sheet.ts` | Sizes, ink of two units, the drawings on the sheet; without DOM |
| `guess.ts` | His eyes (28 x 28 cells) and the network; works in slices of 5 ms so that the page can draw in between |
| `mind.ts` | What he makes of it: the bars, his words, his pose. A change must last 250 ms, and he turns away 1.2 s after the last ink if nothing reaches 35 % |
| `net.ts`, `drawings.json` | The weights, written by `scripts/house/seer/export_net.py`; the sixty drawings |
| `back.png`, `sprites.png`, `sprites.json` | Written by `export_seer.py`, four poses from his approved grid |

**On low screens.** Upright below 780 px and sideways, the hint and the twenty words stand in the place of the bars until his first guess, and again after `Clear the sheet`; that place has one height, so the buttons stay where they are.

**Loaded when he is asked.** All of that is a file of its own (56 KB packed) that the page fetches when the panel opens for the first time; until it is there the house goes on, and without a connection nothing opens. Behind the panel
the house waits, as behind every page. **In the X-ray** the box at his feet says `no drawing yet`, then his last leading word and its per cent, e.g. `last drawing: cat 71%`, also after `Draw one for me`. It is one of the numbers in `Numbers.tsx`, so
the game's boxes keep clear of it; on a phone it has two lines.

**How good he is.** Of 27,940 drawings he had never seen, 95.8 % right at once and 99.1 % among his first three; with half of the ink 79 %. The per cent he shows mean what they say to within 5 points. `scripts/house/seer/RESULTS.md` has every
word, what he mixes up, and how it was measured; the README beside it how to train him again. The data is Google's Quick, Draw!, CC BY 4.0, and the panel says so.

**Checks.** `node --test "tests/seer-*.test.ts"`: he sees and says the same as PyTorch on 500 drawings, any sheet gets an answer, under 10 ms a guess; his words, bars and poses; the sheet on ten screens. `verify-house.mjs` with `seer`: the panel by keys, mouse
and touch, and his box beside those of the game. `node scripts/house/seer/through-page.mjs`: 200 drawings as pointer events on the built page.

## The small game

Sparkle, the left plush of the study's cabinet, takes the Grey Seer's five pots of paint and hides. It begins by itself, needs no words, and never moves Thọ, opens anything or holds anyone up:
while a page is open it waits, without its picture or after an error the house goes on without it, and everything else in the house opens as always.

**The theft** begins in one of three ways (`case 'before'` in `game.ts`): nobody has touched anything for 2.5 s after the first picture; or he moves while the whole paint shelf is on the screen; or he leaves the workshop without having
seen it. In the first, a screen too narrow for the whole workshop shows the shelf and then her, until she passes him or the visitor touches anything; in the second the picture holds until she is on the floor or he comes within 30 units of its
edge, and she hurries. `Game.eye` says whom the camera is with; `House.tsx` obeys it. Reduced motion: the same three, the camera always with him.

**A round.** She carries the pots off on her head, with marks of paint for her first 160 units. She poses as one of nine things. Use the odd one: a pot
comes over to him and hops behind him, and she is off to the next place. Four places, then a second Thọ upstairs who copies every step until a wall stops him. Within 90 units of the Seer the pots go
home and he paints a figure for each; with all five painted they march behind Thọ. As long as there are pots behind Thọ or the Seer paints, the Seer's thing is called `Grey Seer: Give the paint back` and only
sends Thọ to him (`send` in `game.ts`); his panel opens again after the last pot. She sits in the study again; use her there for another round. Not found for 70 s she comes out herself, once before the
first find and twice a round. Reduced motion: nothing hops or runs, everything is where it belongs at once.

| File in `src/house/game/` | What |
|---|---|
| `places.ts` | The nine places and every word |
| `learn.ts` | How she learns, and what she remembers |
| `game.ts` | The rules: one state, one step a frame; without DOM and pictures |
| `show.ts` | From the state to a list of sprites |
| `draw.ts`, `game.png`, `game.json` | The sprites on the canvas; `scripts/house/sparkle.py` draws them, the lower half of the picture is for rooms without their lamp |
| `Odds.tsx`, `beside.ts` | Her boxes in the X-ray, clear of everything else that is written |
| `keep.ts` | Reads and writes her notes in this browser |

**How it hangs together with the house.** `world.guest` is one more thing to use whose place changes; she is it while she can be used. A room asks `pen.home(sprite)` before it draws what the game may have taken: the
workshop its `pot-<colour>` and `grey0` to `grey4`, the study its plush (`sit`). In `house/draw.ts`, `Extras` is all the drawing knows of the game.

**She learns** with multiplicative weights (Hedge). Within 40 units of a place for a quarter of a second, or using it, counts as looking there. After each search a place loses 0.6 to the power of the
places looked at before it; old losses fade by a tenth. The weight is `exp(-2 x losses)`, mixed with a tenth of pure chance. The room he is in, the one he just found her in and places used in this round are left out; a
newcomer's first draw is among hall, study and garden, without the hall if he is there. The X-ray shows the odds of the very draw that put her there. The notes stay in the browser (`localStorage`, `tho-house:sparkle`, with a version); nothing is sent.
`node tests/game/simulate.ts` prints after how many looks made-up visitors find her, against pure chance: with a habit about 6.5 places instead of 4.7.

**To add a place:** a line in `HIDES` in `places.ts` (box and standing place in room coordinates, beside it and never in front of it), and in `sparkle.py` its five sprites: `<id>0` still, `<id>1` what gives her away, `<id>L` and
`<id>R` looking left and right, `<id>Caught`. Then `py scripts/house/sparkle.py`, `py scripts/house/check_sparkle.py`, `node --test "tests/game-*.test.ts"`. If it replaces a thing of the room, name that in `spotOf` (`instead`).
`?seed=N` fixes every draw. Without a seed the ordinary walks of `verify-house.mjs` leave the game out; its parts named `game` play whole rounds.

## Assets

| assetId | What | Made by |
|---|---|---|
| `house-workshop` | Workshop: piece, light, sprites, leads | `workshop.py`, `export.py` |
| `house-garden`, `house-study`, `house-hall`, `house-landing`, `house-gallery`, `house-library` | The other six: piece and sprites; study, landing and library with light, study with leads | their modules, `export.py` |
| `house-stairs`, `house-roof`, `house-night` | Stairs, roof, sky, city, lawn | `shell.py` |
| `house-tho`, `house-tho-climb` | Thọ | `tho.py` from `THO` in `figures.py` |
| `house-seer` | The Grey Seer, seven poses | `seer_pose` in `figures.py` from `SEER` |
| `house-robot`, `house-minis` | The pylon's worker (left, and mirrored right; with and without its card), painted and grey figures | `probe.py`, `minis2.py` |
| `house-seer-panel` | The Seer at his easel: four poses, sheet, brush, wall | `export_seer.py` from `SEER` |
| `house-game` | The small game: Sparkle, her nine disguises, pots, painted figures, the double's tails | `sparkle.py` |
| `house-signs` | The six signs of the cabinet, 7 x 6 each | `SIGNS` in `workshop.py` |

## Known limits

- Hall, gallery and garden have lamps that cannot be switched and give him no lit edge.
- From the garden to the library he runs about 17 seconds: on a way longer than 100 units, or with an arrow held for 0.7 s, he runs.
- The small game: her rules are tested against made-up visitors, not real ones. A phone held upright shows 167 units of the house, so there she is out of sight sooner than on a wide screen.
- The numbers under the machines give way to the robot's panel; only the robot keeps its own then, and on a phone as low as 375 x 548 that has no room either.
- The Seer knows twenty words and has no "none of these": whatever is drawn, he names one of them. His weakest is the mouse (80 %), for the data set mixes animals and computer mice under that word.
- With reduced motion some phones show the Seer without his feet from the place where he is used; then his number is missing until Thọ goes on to the right.
- `find_thing` finds the first of several things with one name: four rooms have a "Lamp".
- The packed file needs its two folders beside it for the album and the CV.
- A build without git and without `VERCEL_GIT_COMMIT_SHA` shows only its day.
- Not tested: real phones, a real pen, a screen reader, Safari and Firefox, the numbers on a Vercel build.
