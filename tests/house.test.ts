import assert from 'node:assert/strict'
import test from 'node:test'
import { abovePanel, aimX, aimY, ALL, fit, inRow, panelRoom } from '../src/house/camera.ts'
import { climbed, FLOOR, PLACES, rise, STAIRS, stairY, STOREY, top, WALK, WALLS, type Lane } from '../src/house/layout.ts'
import { climb, climbPose, goUse, HIP, isOn, lean, lightOn, nearest, newWorld, rowOf, SPOTS, START, step, STRIDE, treads, walkPose, walkTo, type World } from '../src/house/world.ts'

/** Every step of every test: inside the house, on a floor or on the stairs, and no jump. */
function tick(w: World, push: -1 | 0 | 1 = 0) {
  const x = w.x, y = rowOf(w)
  step(w, 16, push)
  if (w.lane === 'stairs') assert.ok(w.x >= STAIRS.top && w.x <= STAIRS.foot, `on the stairs at ${w.x}`)
  else assert.ok(w.x >= WALK[w.lane].min && w.x <= WALK[w.lane].max, `out of the house at ${w.x}`)
  // At a run 110 units a second are 1.76 in 16 ms; on the stairs 58 are 0.93, and a riser is at most 1.84 times as steep.
  assert.ok(Math.abs(w.x - x) <= 1.77 && Math.abs(rowOf(w) - y) <= 2, `jumped from ${x},${y} to ${w.x},${rowOf(w)}`)
}
const run = (w: World, ms: number, push: -1 | 0 | 1 = 0) => { for (let t = 0; t < ms; t += 16) tick(w, push) }
const until = (w: World, done: () => boolean, push: -1 | 0 | 1 = 0) => { let n = 0; while (!done()) { assert.ok(n++ < 6000, 'stuck'); tick(w, push) } }
const middle = (id: string) => { const p = PLACES.find((q) => q.id === id)!; return { x: p.x + p.w / 2, lane: p.lane } }
/** The way a player with only the keyboard goes. */
function byKeys(w: World, to: { x: number; lane: Lane }) {
  if (w.lane !== to.lane) {
    const end = w.lane === 'ground' ? STAIRS.foot : STAIRS.top
    until(w, () => Math.abs(w.x - end) < 5, w.x < end ? 1 : -1)
    climb(w, to.lane)
    until(w, () => w.lane === to.lane && !w.goal)
  }
  until(w, () => Math.abs(w.x - to.x) < 2, w.x < to.x ? 1 : -1)
}

test('from every room to every other room, by tap and by keys', () => {
  for (const a of PLACES) for (const b of PLACES) if (a !== b) for (const keys of [false, true]) {
    const w = newWorld(), from = middle(a.id), to = middle(b.id)
    w.x = from.x; w.lane = from.lane
    if (keys) byKeys(w, to)
    else { walkTo(w, to.x, to.lane); until(w, () => !w.goal); assert.equal(w.x, to.x) }
    assert.equal(w.lane, to.lane, `${a.id} to ${b.id}`)
  }
})

test('a change of mind anywhere on the stairs, by keys, by tap and by the arrows', () => {
  for (const [from, to] of [['ground', 'upper'], ['upper', 'ground']] as const)
    // At a run the whole flight takes 4.2 s: every moment here is still on it.
    for (let after = 0; after < 3900; after += 130) for (const how of ['keys', 'tap', 'arrows']) {
      const w = newWorld()
      w.lane = from; w.x = from === 'ground' ? STAIRS.foot : STAIRS.top
      climb(w, to); run(w, after)
      if (how === 'keys') climb(w, from)
      else if (how === 'tap') walkTo(w, middle('workshop').x, from)
      else { const back = from === 'ground' ? 1 : -1; tick(w, back); until(w, () => w.lane === from, back) }
      until(w, () => !w.goal && w.mode === 'stand')
      assert.equal(w.lane, from)
    }
})

test('let go of the arrow on the stairs and he stops with his feet on the treads', () => {
  for (let ms = 400; ms < 6500; ms += 90) for (const push of [-1, 1] as const) {
    const w = newWorld()
    w.lane = 'stairs'; w.x = push < 0 ? STAIRS.foot : STAIRS.top
    run(w, ms, push); run(w, 700)
    assert.equal(w.mode, 'stand')
    if (w.lane === 'stairs') assert.ok(Math.abs(climbed(w.x) / STAIRS.tread - Math.round(climbed(w.x) / STAIRS.tread)) < 1e-6)
  }
})

test('the flight joins both floors, and Up and Down only work at its ends', () => {
  assert.equal(stairY(STAIRS.foot), STOREY + FLOOR)
  assert.equal(stairY(STAIRS.top), FLOOR)
  assert.equal(rise(STAIRS.treads), top('ground') - top('upper'))
  const w = newWorld()
  w.x = middle('study').x
  climb(w, 'upper'); assert.equal(w.goal, null)
  w.x = STAIRS.foot; climb(w, 'ground'); assert.equal(w.goal, null)
  for (const face of [1, -1] as const) for (let x: number = STAIRS.top; x <= STAIRS.foot; x++) {
    const n = climbPose(x, face)
    assert.ok(n === null || (n >= 0 && n < 108))
    if (n === null) assert.ok(rowOf({ ...w, lane: 'stairs', x }) % STOREY === FLOOR, `a walk frame between the floors at ${x}`)
  }
})

test('he reaches and uses every thing from the far ends of both floors', () => {
  for (const lane of ['ground', 'upper'] as const) for (const x of [WALK[lane].min, WALK[lane].max]) for (const s of SPOTS) {
    const w = newWorld()
    w.lane = lane; w.x = x
    goUse(w, s.id)
    until(w, () => (s.go ? !w.goal : w.reacted[s.id] !== undefined))
    if (s.go) assert.equal(w.lane, s.go)
    else { run(w, 800); assert.equal(w.face, s.face); assert.equal(w.goal, null) }
  }
})

const onStairs = SPOTS.filter((s) => s.lane === 'stairs')
/** He has used it and stands on its step, both shoes on treads. */
function usedThere(w: World, s: (typeof SPOTS)[number]) {
  until(w, () => w.reacted[s.id] !== undefined)
  assert.deepEqual([w.mode, w.x, w.lane, w.face], ['use', s.at, 'stairs', s.face], s.id)
  assert.equal((STOREY + FLOOR - rowOf(w)) % STAIRS.riser, 0, `${s.id} is used between two treads`)
  assert.ok(climbPose(w.x, w.face, true)! >= 108)
  run(w, 800)
  assert.deepEqual([w.mode, w.x, nearest(w)], ['stand', s.at, s.id])
}

test('what hangs along the stairs is used from its own step, from above and from below, by tap and by keys', () => {
  assert.ok(onStairs.length >= 8)
  assert.equal(new Set(onStairs.map((s) => s.at)).size, onStairs.length, 'two things share a step')
  for (const s of onStairs) for (const lane of ['ground', 'upper'] as const) {
    // A tap, and Enter after Tab, both go there from wherever he is.
    const w = newWorld()
    w.lane = lane; w.x = middle(lane === 'ground' ? 'workshop' : 'gallery').x
    goUse(w, s.id); usedThere(w, s)
    // The arrow is held and let go just before the step, then Enter uses what the label names.
    const k = newWorld(), up = lane === 'ground'
    k.lane = 'stairs'; k.x = up ? STAIRS.foot : STAIRS.top
    until(k, () => Math.abs(k.x - s.at) < STAIRS.tread - 1, up ? -1 : 1)
    assert.equal(nearest(k), null, 'no label while he climbs')
    until(k, () => k.mode === 'stand')
    assert.equal(k.x, s.at)
    assert.equal(nearest(k), s.id)
    goUse(k, nearest(k)!); usedThere(k, s)
  }
})

test('a change of mind on the way to a thing on the stairs', () => {
  for (const from of ['ground', 'upper'] as const) for (const s of onStairs) for (let after = 0; after < 6000; after += 470) for (const how of ['other', 'floor', 'keys', 'arrow']) {
    const w = newWorld(), other = onStairs[(onStairs.indexOf(s) + 4) % onStairs.length]
    w.lane = from; w.x = from === 'ground' ? STAIRS.foot : STAIRS.top
    goUse(w, s.id); run(w, after)
    const before = w.used[s.id] ?? 0
    if (how === 'other') { goUse(w, other.id); usedThere(w, other) }
    else if (how === 'arrow') { const back = from === 'ground' ? 1 : -1; tick(w, back); until(w, () => w.lane === from, back) }
    else { if (how === 'keys') climb(w, from); else walkTo(w, middle('workshop').x, from); until(w, () => !w.goal && w.mode === 'stand'); assert.equal(w.lane, from) }
    assert.ok((w.used[s.id] ?? 0) - before <= 1, `${s.id} used again`)
    assert.equal(w.due, null)
  }
})

test('the ends of each floor stop him, held key or tap', () => {
  for (const lane of ['ground', 'upper'] as const) for (const push of [1, -1] as const) {
    const w = newWorld(), end = push > 0 ? WALK[lane].max : WALK[lane].min
    w.lane = lane; w.x = middle(lane === 'ground' ? 'hall' : 'landing').x
    until(w, () => w.x === end, push); run(w, 100, push)
    assert.equal(w.mode, 'stand')
    walkTo(w, push * -99999, lane); until(w, () => !w.goal)
    assert.equal(w.x, push > 0 ? WALK[lane].min : WALK[lane].max)
  }
})

test('a new order mid-way always wins, so he is never stuck', () => {
  const w = newWorld()
  for (let i = 0; i < 400; i++) {
    if (i % 3) goUse(w, SPOTS[(i * 7) % SPOTS.length].id)
    else walkTo(w, (i * 311) % 1700, i % 2 ? 'upper' : 'ground')
    run(w, (i * 137) % 2900)
    if (i % 5 === 0) run(w, 200, i % 2 ? 1 : -1)
    if (i % 7 === 0) climb(w, i % 2 ? 'upper' : 'ground')
  }
  goUse(w, 'lamp')
  until(w, () => w.mode === 'use')
  assert.equal(w.x, SPOTS.find((s) => s.id === 'lamp')!.at)
})

test('every thing can be the one Enter uses, and stands inside its own room', () => {
  const seen = new Set<string | null>()
  const w = newWorld()
  for (const lane of ['ground', 'upper'] as const) { w.lane = lane; for (let x = WALK[lane].min; x <= WALK[lane].max; x++) { w.x = x; seen.add(nearest(w)) } }
  w.lane = 'stairs'
  for (let n = 1; n < STAIRS.treads; n++) { w.x = STAIRS.start - STAIRS.tread * n; seen.add(nearest(w)) }
  assert.equal(new Set(SPOTS.map((s) => s.id)).size, SPOTS.length)
  for (const s of SPOTS) {
    const p = PLACES.find((q) => q.id === s.room)!
    assert.ok(seen.has(s.id), s.id)
    assert.ok(s.box[0] >= p.x && s.box[0] + s.box[2] <= p.x + p.w && s.box[1] >= top(p.lane) && s.box[1] + s.box[3] <= top(p.lane) + STOREY, `${s.id} leaves the ${p.name}`)
    const [a, b] = s.lane === 'stairs' ? [STAIRS.top + 1, STAIRS.foot - 1] : [WALK[s.lane].min, WALK[s.lane].max]
    assert.ok(s.at >= a && s.at <= b, `${s.id} is used from outside`)
  }
})

test('the rooms of a floor stand side by side without a gap', () => {
  for (const lane of ['ground', 'upper'] as const) {
    const rooms = PLACES.filter((p) => p.lane === lane).sort((a, b) => a.x - b.x)
    rooms.slice(1).forEach((p, i) => assert.equal(p.x, rooms[i].x + rooms[i].w))
  }
})

test('the lamp goes off and on again', () => {
  const w = newWorld()
  goUse(w, 'lamp'); run(w, 8000)
  assert.equal(isOn(w, 'lamp'), false)
  goUse(w, 'lamp'); run(w, 2000)
  assert.equal(isOn(w, 'lamp'), true)
})

test('the legs lean back as far as he has moved on, the hips not at all', () => {
  for (let walked = 0; walked < 16 * STRIDE; walked++) {
    const { frame, past } = walkPose(walked)
    assert.equal(frame * STRIDE + 2 + past, walked % (8 * STRIDE))
    assert.equal(lean(HIP, past), 0)
    assert.equal(lean(72, past), 0 - past)
  }
})

test('the lamp lights him in its cone only, one step weaker at the rim', () => {
  const lamp = { x: 258, y: 78, open: 0.85 }
  assert.deepEqual([0, 90, -90, 100, -100, 110, 117].map((d) => lightOn(lamp, d)), [2, 2, 2, 1, 1, 0, 0])
})

test('on the stairs one or two treads carry him, right under him', () => {
  for (const face of [1, -1] as const) for (let x = STAIRS.start - 9 * 22; x < STAIRS.start - 9; x++) {
    const on = treads(x, face)
    assert.ok(on.length >= 1 && on.length <= 2, `${on.length} treads at ${x}`)
    for (const n of on) assert.ok(Math.abs(climbed(x) - n * STAIRS.tread) <= 6)
  }
})

/** Width, height, device pixels per CSS pixel. */
const SCREENS = [[1440, 900, 1], [1920, 1080, 1], [1440, 900, 2], [768, 1024, 2], [390, 844, 3], [844, 390, 3]] as const

test('near by the view never goes past the outer wall on the right', () => {
  for (const [w, h, dpr] of SCREENS) for (const still of [false, true]) {
    const size = fit(w, h, dpr, false)
    assert.equal(aimX(WALK.ground.max, size, still) + size.w, WALLS.right, `${w}x${h}@${dpr}`)
    // And wherever he stands, there is something to see on both sides of him.
    for (let x = WALK.ground.min; x <= WALK.ground.max; x += 3) { const left = aimX(x, size, still), room = Math.min(x, WALLS.right - x, 40); assert.ok(left >= 0 && x - left >= room && left + size.w - x >= room, `${w}: at the edge of the screen at ${x}`) }
  }
})

test('the whole house is on every screen, both ends and both floors, until he walks out into the garden', () => {
  for (const [w, h, dpr] of SCREENS) for (const still of [false, true]) {
    const size = fit(w, h, dpr, true), name = `${w}x${h}@${dpr}`
    for (const x of [320, 860, START.x, WALK.ground.max]) {
      const left = aimX(x, size, still), up = aimY(STOREY + FLOOR, size, still)
      assert.ok(left <= ALL.left && left + w / size.scale >= ALL.right - 1, `${name}: ${left} to ${left + w / size.scale}`)
      assert.ok(up <= ALL.top && up + h / size.scale >= ALL.bottom - 1, `${name}: ${up} to ${up + h / size.scale}`)
    }
    const out = aimX(WALK.ground.min, size, still)
    assert.ok(out <= WALK.ground.min && out + w / size.scale > WALK.ground.min, `${name}: he is off screen in the garden`)
    const px = size.scale * dpr
    // Sharp where whole pixels fill the screen to 85 %, else as large as it fits.
    const fits = Math.min((w * dpr) / (ALL.right - ALL.left), (h * dpr) / (ALL.bottom - ALL.top))
    if (size.k === 1 && px >= 1) assert.ok(Number.isInteger(px) && px / fits >= 0.85, `${name}: ${px} px a unit`)
    else assert.ok(Math.abs(px - fits) < 1e-9 && size.k >= px, `${name}: ${px} px a unit`)
    assert.equal(size.map, size.scale < 0.75)
  }
  assert.deepEqual(SCREENS.map(([w, h, dpr]) => fit(w, h, dpr, true).map), [false, false, false, true, true, true])
})

test('the robot and the cabinet stay in view above its panel', () => {
  for (const [w, h, dpr] of [[1440, 900, 1], [768, 1024, 2], [390, 844, 3], [390, 664, 3], [375, 667, 2], [375, 548, 2], [360, 612, 3]] as const) for (const xray of [false, true]) {
    const size = fit(w, h, dpr, false), edge = h - 8 - panelRoom(size, xray)
    const at = abovePanel({ x: aimX(START.x, size, false), y: aimY(STOREY + FLOOR, size, false) }, size, edge, false, xray)
    for (const id of ['probe', 'cabinet']) {
      const [x, y, bw, bh] = SPOTS.find((s) => s.id === id)!.box
      assert.ok(x >= at.x && x + bw <= at.x + w / size.scale && (y - at.y) * size.scale >= 64 && (y + bh - at.y) * size.scale <= edge, `${id} at ${w}`)
    }
  }
})

test('number boxes: on screen, clear of each other, each on its own line, or left out', () => {
  for (const width of [390, 768, 1440]) for (let from = -900; from < width; from += 7) for (const scale of [1, 7 / 3, 4]) {
    const boxes = [[90, 74, 150], [350, 334, 172], [398, 411, 110]].map(([line, mid, w]) => ({ line: from + line * scale, want: from + mid * scale - w / 2, w }))
    const left = inRow(boxes, width)
    let last = -Infinity
    left.forEach((x, i) => {
      const { line, w } = boxes[i]
      if (x === null) return
      assert.ok(x >= 8 && x + w <= width - 8 && x >= last + 8 && x <= line && x + w >= line, `${width} ${scale} ${from}: ${left}`)
      last = x + w
    })
    if (boxes.every((b) => b.line > b.w && b.line < width - b.w)) assert.ok(left.every((x) => x !== null), `${width} ${scale} ${from}: one is missing`)
  }
})
