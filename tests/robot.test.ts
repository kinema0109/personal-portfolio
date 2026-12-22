import assert from 'node:assert/strict'
import test from 'node:test'
import { CASE_IDS, CASES, type CaseId } from '../src/content/caseDiagrams.ts'
import { galleryItems } from '../src/content/gallery.ts'
import { en } from '../src/content/i18n/en.ts'
import { PROJECTS } from '../src/content/projects.ts'
import { pageOf } from '../src/house/pages.ts'
import { ask, contact, DRAWERS, find_projects, find_thing, get_cv, leave, list_skills, newTalk, open_case, REQUESTS, run, sum, tick, TRIP, write, type Result } from '../src/house/robot.ts'
import { drawers, flight, HOME } from '../src/house/rooms/workshop/flight.ts'
import { ANSWER, goUse, nearest, newWorld, SPOTS, step } from '../src/house/world.ts'

const empty = (r: Result) => r.found === null || (Array.isArray(r.found) && r.found.length === 0)
/** Presses a request and lets the clock run until its last result. */
function wait(t: ReturnType<typeof newTalk>, from: number, calm: boolean) {
  let now = from, result: Result | null = null
  while (!result) { now += 16; result = tick(t, now, calm); assert.ok(now < from + 5000, 'never done') }
  return { now, result }
}

test('every request finds something, and says so in the log and in the X-ray', () => {
  for (const calm of [false, true]) REQUESTS.forEach((request, i) => {
    const t = newTalk()
    assert.equal(ask(t, i, 0, calm), null)
    assert.equal(t.log.at(-1)!.line, '')
    const { now, result } = wait(t, 0, calm), calls = request.then ? 2 : 1
    assert.equal(empty(result), false, request.label)
    assert.equal(t.log.length, calls)
    for (const e of t.log) { assert.ok(e.call && e.line && e.short); assert.match(e.time, /^(under 0\.1|\d+\.\d) ms$/) }
    assert.ok(now <= calls * 1500 + 40, `${request.label} took ${now} ms`)
    assert.equal(t.drawer.open, DRAWERS.indexOf(result.fn))
  })
})

test('the calls and their results are written as specified', () => {
  const lines = REQUESTS.map(({ first }) => [write(first), sum(run(first)).line])
  assert.deepEqual(lines[0], ['find_projects({ skill: "MongoDB" })', '2 projects: CBPO, TheAvoTree'])
  assert.deepEqual(lines[2], ['list_skills({ group: "backend" })', '6 skills'])
  assert.deepEqual(lines[3], ['get_cv()', 'CV'])
  assert.deepEqual(lines[4], ['contact()', 'email, GitHub, LinkedIn'])
  assert.deepEqual(lines[5], ['find_thing({ name: "3D printer" })', 'workshop, ground floor'])
  assert.equal(sum(run(REQUESTS[0].first)).short, '2 projects')
})

test('the second call of a pair uses the result of the first', () => {
  const { first, then } = REQUESTS[1]
  assert.deepEqual(then!(run(first)), { fn: 'open_case', args: { id: 'cbpo-mcp' } })
  assert.equal(then!({ fn: 'find_projects', found: [] }), null)
})

test('an unknown name gives an empty result, never an exception', () => {
  for (const name of ['', 'COBOL', 'constructor', '__proto__']) {
    assert.deepEqual(find_projects({ skill: name }), [])
    assert.equal(open_case({ id: name }), null)
    assert.deepEqual(list_skills({ group: name }), [])
    assert.equal(find_thing({ name }), null)
  }
  assert.ok(get_cv().file && contact().length === 3)
  for (const r of [run({ fn: 'find_projects', args: { skill: '' } }), run({ fn: 'open_case', args: { id: '' } }), run({ fn: 'find_thing', args: { name: '' } })]) assert.ok(sum(r).line)
})

test('every thing is found by its name, and what it opens exists', () => {
  for (const s of SPOTS) {
    const name = s.label.split(':')[0]
    // Several rooms have a lamp, and a shelf and a branch can stand for one project: the first one is found.
    assert.equal(find_thing({ name })?.id, SPOTS.find((q) => q.label.split(':')[0] === name)!.id, name)
    const page = pageOf(s)
    if (page?.kind === 'project') assert.ok(s.label.endsWith(PROJECTS.find((p) => p.id === page.id)!.name), s.label)
    if (page?.kind !== 'case') continue
    assert.ok(s.label.endsWith(`: ${open_case(page)!.title}`), s.label)
    assert.equal(en.story[page.id].length, CASES[page.id].focus.length, `${page.id} has lines for every step`)
  }
})

test('everything a room may open is there', () => {
  for (const id of CASE_IDS) assert.deepEqual(pageOf({ opens: `case:${id}` }), { kind: 'case', id })
  assert.deepEqual(pageOf({ opens: 'cbpo-mcp' }), { kind: 'case', id: 'cbpo-mcp' })
  for (const { id: opens } of PROJECTS) assert.deepEqual(pageOf({ opens }), { kind: 'project', id: opens })
  for (const opens of ['projects', 'gallery', 'cv', 'contact', 'seer'] as const) assert.equal(pageOf({ opens })?.kind, opens)
  for (const opens of ['robot', 'xray'] as const) assert.equal(pageOf({ opens }), null)
  for (const s of SPOTS) if (s.picture) assert.ok(s.opens === 'gallery' && galleryItems.some((i) => i.file === s.picture), `${s.id} names no picture of the gallery`)
})

test('pressed again it skips the flight; another request ends the first and starts', () => {
  const t = newTalk()
  ask(t, 0, 0, false)
  assert.equal(ask(t, 0, 100, false)?.fn, 'find_projects')
  assert.equal(t.busy, null)
  assert.equal(t.log.length, 1)
  ask(t, 1, 200, false)
  assert.equal(ask(t, 1, 300, false)?.fn, 'open_case', 'both calls of the pair')
  ask(t, 1, 400, false)
  assert.equal(ask(t, 4, 500, false), null)
  assert.equal(t.busy!.request, 4)
  assert.ok(t.log.slice(0, -1).every((e) => e.result), 'nothing left half written')
  leave(t, 600)
  assert.equal(t.busy, null)
  assert.equal(DRAWERS[t.drawer.open], 'open_case', 'the cabinet stands as in the picture')
})

test('the robot flies to the drawer and back in whole units, and not at all with reduced motion', () => {
  for (let open = 0; open < DRAWERS.length; open++) {
    let last = flight({ open, was: 1, since: 0, trip: true }, 0)
    assert.deepEqual([last.x, last.y], [HOME.x, HOME.y])
    for (let now = 0; now <= TRIP.back + 50; now += 16) {
      const at = flight({ open, was: 1, since: 0, trip: true }, now)
      assert.ok(Number.isInteger(at.x) && Number.isInteger(at.y) && Math.hypot(at.x - last.x, at.y - last.y) < 14, `drawer ${open} at ${now}`)
      last = at
    }
    assert.deepEqual(last, { ...HOME, right: false, card: true })
    assert.deepEqual(flight({ open, was: 1, since: 0, trip: false }, 60), { ...HOME, right: false, card: true })
    assert.deepEqual(drawers({ open, was: 1, since: 0, trip: false }, 0), [`drawer${open}`])
  }
})

test('from its own standing place Enter means that very thing', () => {
  for (const s of SPOTS) { const w = newWorld(); w.x = s.at; w.lane = s.lane; assert.equal(nearest(w), s.id) }
})

test('a thing answers first and then opens; who walks on gets nothing; the pylon only switches', () => {
  for (const s of SPOTS.filter((q) => q.opens)) for (const calm of [false, true]) {
    const w = newWorld()
    w.x = s.at; w.lane = s.lane; w.calm = calm
    goUse(w, s.id)
    let hit = -1
    for (let ms = 0; ms < 2000 && !w.open; ms += 16) { step(w, 16, 0); if (hit < 0 && w.reacted[s.id] !== undefined) hit = w.now }
    if (s.opens === 'xray') { assert.equal(w.xray, true); assert.equal(w.open, null); continue }
    assert.equal(w.open, s.id)
    assert.ok(w.now - hit <= (calm ? 16 : ANSWER + 16), `${s.id} answered for ${w.now - hit} ms`)
  }
  const w = newWorld()
  w.x = SPOTS.find((s) => s.id === 'rack')!.at
  goUse(w, 'rack')
  while (!w.due) step(w, 16, 0)
  step(w, 16, 1)
  for (let ms = 0; ms < 1000; ms += 16) step(w, 16, 0)
  assert.equal(w.open, null)
})
