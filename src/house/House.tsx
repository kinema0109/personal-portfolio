import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { abovePanel, aimX, aimY, fit, laneAt, onHouse, panelRoom, type Size } from './camera.ts'
import { draw, loadArt, type Art, type Extras, type Scene, type View } from './draw'
import { FLOOR, place, STOREY, top, type Lane } from './layout.ts'
import { Numbers, placeNumbers } from './Numbers'
import { GalleryPanel } from '../components/GalleryPanel'
import { pageOf, type Page } from './pages.ts'
import { Paper } from './Paper'
import { ask, leave, newTalk, tick, type Entry, type Result } from './robot.ts'
import { RobotPanel } from './RobotPanel'
import type { SeerPanel } from './seer/SeerPanel'
import { flight, HOME } from './rooms/workshop/flight.ts'
import { extras, loadGame, type GameArt } from './game/draw'
import { eyeX, hasPaint, oddsNow, send, stepGame, type Game } from './game/game.ts'
import { openGame, write } from './game/keep.ts'
import { Odds, placeOdds } from './game/Odds'
import { apart, type Rect } from './game/beside.ts'
import { PAINT, SEER, SPARKLE } from './game/places.ts'
import colours from './art/colours.json'
import { climb, moving, nearest, newWorld, rowOf, spot, START, step, thing, things as all, walkTo, type Spot, type World } from './world.ts'

/** The smallest finger target, in CSS px. */
const TOUCH = 44
/** The X-ray's wipe in house.css, and a little more: as long both pictures are drawn. */
const WIPE = 500

const measure = (whole: boolean) => fit(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, whole)
/** A button is as large as its thing, but never smaller than a finger, round its middle. */
const target = ([x, y, w, h]: Spot['box'], s: number) => {
  const width = Math.max(TOUCH, w * s), height = Math.max(TOUCH, h * s)
  return { left: (x + w / 2) * s - width / 2, top: (y + h / 2) * s - height / 2, width, height }
}
const dropFocus = () => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur() }

export function House() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const blueprint = useRef<HTMLCanvasElement>(null)
  const numbers = useRef<HTMLDivElement>(null)
  const fps = useRef<HTMLElement>(null)
  const things = useRef<HTMLDivElement>(null)
  const tag = useRef<HTMLSpanElement>(null)
  const bubble = useRef<HTMLParagraphElement>(null)
  const panel = useRef<HTMLElement>(null)
  const world = useRef<World>(newWorld())
  const talk = useRef(newTalk())
  /** The small game, from when its picture is there. */
  const play = useRef<{ game: Game; art: GameArt } | null>(null)
  const odds = useRef<HTMLDivElement>(null)
  /** The Seer is to get his paint back. */
  const [paint, setPaint] = useState(false)
  const [chance, setChance] = useState<ReturnType<typeof oddsNow>>(null)
  /** Sparkle as a thing to use. The double moves; the frame loop takes the button along. */
  const [guest, setGuest] = useState<Spot | null>(null)
  const held = useRef<(-1 | 1)[]>([])
  /** The finger that is down, and from when on he follows it: a quick tap means the place it hit, even if the camera cuts away under it. */
  const drag = useRef<{ x: number; y: number; from: number } | null>(null)
  const cam = useRef<{ x: number; y: number } | null>(null)
  const tap = useRef<Scene['tap']>(null)
  /** Frames since `mark`, for the X-ray; once a second they are written into its box. */
  const count = useRef({ frames: 0, mark: 0, done: false })
  const [art, setArt] = useState<Art | null>(null)
  const [whole, setWhole] = useState(false)
  const [size, setSize] = useState(() => measure(false))
  /** What the camera shows until he moves: a thing reached with Tab, and at first the whole workshop where a screen can hold it. */
  const look = useRef(size.w < START.room.w ? null : { x: START.room.x + START.room.w / 2, row: STOREY + FLOOR })
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [pointed, setPointed] = useState<string | null>(null)
  const [near, setNear] = useState<string | null>(null)
  /** A key press would go to a button that is not a thing. */
  const [elsewhere, setElsewhere] = useState(false)
  const [line, setLine] = useState<World['say']>(null)
  const [moved, setMoved] = useState(false)
  const [xray, setXray] = useState(false)
  /** The robot's panel, and the site's pages in a dialog. */
  const [asking, setAsking] = useState(false)
  const [log, setLog] = useState<readonly Entry[]>([])
  const [page, setPage] = useState<Page | null>(null)
  /** The Seer's panel, his network and his drawings: loaded when he is first asked. */
  const Seer = useRef<typeof SeerPanel>(null)
  /** His last guess of this visit, e.g. `cat 71%`. */
  const [drawing, setDrawing] = useState<string | null>(null)
  /** Where the focus goes when the dialog closes. */
  const back = useRef<HTMLElement | null>(null)
  /** The visitor has pressed, tapped or focused anything at all. */
  const handled = useRef(false)
  /** The camera goes with him while he walks where the robot sent him. */
  const sent = useRef(false)

  // The title is the house's own; the site's language provider puts the site's there first.
  useEffect(() => { void loadArt().then((a) => { document.title = 'A house to walk around'; setArt(a) }) }, [])
  useEffect(() => {
    const on = () => { handled.current = true }, kinds = ['keydown', 'pointerdown', 'focusin', 'click'] as const
    for (const kind of kinds) window.addEventListener(kind, on, true)
    return () => { for (const kind of kinds) window.removeEventListener(kind, on, true) }
  }, [])
  // The game's picture comes after the first picture of the house. Without it there is no game, and nothing else is missing.
  useEffect(() => { if (art) void loadGame(colours.glow).then((a) => { play.current = { art: a, game: openGame(world.current.now) } }, console.error) }, [art])
  useEffect(() => {
    const onSize = () => setSize(measure(whole))
    onSize()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => setStill(motion.matches)
    window.addEventListener('resize', onSize)
    motion.addEventListener('change', onMotion)
    return () => { window.removeEventListener('resize', onSize); motion.removeEventListener('change', onMotion) }
  }, [whole])

  // Enter uses this one, and its label shows.
  const lit = size.map ? null : pointed ?? (asking || elsewhere ? null : near)

  const openPage = (next: Page, from: HTMLElement | null) => {
    held.current = []; drag.current = null
    world.current.goal = null
    back.current = from
    setPage(next)
  }
  const inPanel = () => (panel.current?.contains(document.activeElement) ? document.activeElement as HTMLElement : panel.current?.querySelector('button') ?? null)
  /** A thing has answered: what it opens. */
  const openThing = (id: string) => {
    const s = spot(id), next = pageOf(s)
    if (s.opens === 'robot') { held.current = []; sent.current = false; look.current = null; setPointed(null); setWhole(false); setAsking(true); return }
    const button = document.querySelector<HTMLElement>(`[data-thing=${id}]`)
    if (next?.kind === 'seer') {
      const { x } = world.current
      // On a slow line the house goes on meanwhile; who has walked on does not want it any more, and without a line nothing opens.
      void import('./seer/SeerPanel').then((m) => { Seer.current = m.SeerPanel; if (world.current.x === x && !shown.current.page) openPage(next, button) }, console.error)
    } else if (next) openPage(next, button)
  }
  /** The robot is back with its last card: what it found opens by itself where it is one thing. */
  const show = (r: Result) => {
    if (r.fn === 'open_case' && r.found) openPage({ kind: 'case', id: r.found.id }, inPanel())
    if (r.fn === 'get_cv') openPage({ kind: 'cv' }, inPanel())
    if (r.fn === 'find_thing' && r.found) { sent.current = true; walkTo(world.current, r.found.at, r.found.lane) }
  }
  const closePanel = (focus: boolean) => {
    if (!asking) return
    leave(talk.current, world.current.now)
    sent.current = false
    setAsking(false)
    if (focus) document.querySelector<HTMLElement>('[data-thing=probe]')?.focus({ preventScroll: true })
  }
  const request = (i: number) => {
    sent.current = false
    world.current.goal = null
    const done = ask(talk.current, i, world.current.now, still)
    if (done) show(done)
  }
  // The dialog has closed and let go of the focus by now.
  useEffect(() => {
    if (page || !back.current) return
    back.current.focus({ preventScroll: true })
    back.current = null
  }, [page])

  const live = { lit, still, page, asking, openThing, show, closePanel }
  const shown = useRef(live)
  shown.current = live

  /** Label and speech lie over the picture, whole on the screen. */
  const placeLabel = (view: { x: number; y: number }, s: Size) => {
    const el = tag.current, id = shown.current.lit, s0 = id && thing(world.current, id)
    if (!el || !s0) return []
    const [x, y, w] = s0.box
    const left = Math.max(8, Math.min(s.width - el.offsetWidth - 8, (x + w / 2 - view.x) * s.scale - el.offsetWidth / 2))
    const up = Math.max(62, (y - view.y) * s.scale - 8 - el.offsetHeight)
    el.style.transform = `translate(${Math.round(left)}px, ${Math.round(up)}px)`
    return [{ x: left, y: up, w: el.offsetWidth, h: el.offsetHeight }]
  }
  // Another label is another width, and must not wait for the next frame in the old one's place.
  useLayoutEffect(() => { if (cam.current) placeLabel({ x: Math.round(cam.current.x), y: Math.round(cam.current.y) }, size) })

  useEffect(() => {
    const g = canvas.current?.getContext('2d'), b = blueprint.current?.getContext('2d')
    if (!g || !b || !art) return
    let cut = true // Another scale is another picture: the camera cuts to it.
    let raf = 0
    let last = performance.now()
    let was = world.current.xray, wipe = 0
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame)
      const w = world.current
      const { lit: rim, still: calm, page: reading, asking: open } = shown.current
      // Frames over the last second; a page that was in the background starts counting anew.
      const c = count.current
      if (c.mark === 0 || time - last > 500) { c.frames = 0; c.mark = time }
      else if (++c.frames && time - c.mark >= 1000) {
        if (fps.current) { fps.current.textContent = `${Math.round((c.frames * 1000) / (time - c.mark))} fps`; c.done = true }
        c.frames = 0; c.mark = time
      }
      // Never negative: the first frame's clock can be a little behind performance.now().
      const ms = Math.max(0, Math.min(50, time - last))
      last = time
      if (drag.current && cam.current && time > drag.current.from) {
        const x = cam.current.x + drag.current.x / size.scale
        walkTo(w, x, laneAt(x, cam.current.y + drag.current.y / size.scale))
      }
      // Behind an open page the house waits.
      w.calm = calm
      if (!reading) {
        step(w, ms, held.current.at(-1) ?? 0)
        const done = tick(talk.current, w.now, calm)
        if (done) shown.current.show(done)
        if (w.open) { const id = w.open; w.open = null; shown.current.openThing(id) }
      }
      if (w.mode !== 'stand') look.current = null
      if (w.xray !== was) { was = w.xray; wipe = calm ? 0 : time + WIPE }

      let p = play.current, game: Extras | null = null
      // Whatever goes wrong in the game, the house goes on without it. It steps before the camera, on the picture the visitor has before them.
      if (p && cam.current) try {
        const { notes } = p.game
        if (!reading) stepGame(p.game, w, { x: Math.round(cam.current.x), y: Math.round(cam.current.y), w: size.w, h: size.h }, open, handled.current)
        if (p.game.notes !== notes) write(p.game)
        // What the visitor asks to see comes before the theft.
        if (open || look.current) p.game.eye = null
        game = extras(p.game, w, p.art)
      } catch (e) { console.error(e); p = play.current = null; w.guest = null }
      const eye = p?.game.eye

      // The camera leads him a little and settles without overshoot.
      let want = {
        x: aimX(eye === 'her' ? eyeX(p!.game) : look.current?.x ?? w.x + (calm || size.whole || !moving(w) || w.lane === 'stairs' ? 0 : w.face * 18), size, calm && !look.current),
        y: aimY(look.current?.row ?? rowOf(w), size, calm),
      }
      if (eye === 'held' && !cut) want = cam.current!
      const edge = open && panel.current ? panel.current.offsetTop : size.height
      if (open) want = abovePanel(want, size, edge, sent.current, w.xray)
      const from = (!cut && cam.current) || want
      cut = false
      const ease = (a: number, z: number) => (calm || Math.abs(z - a) < 0.5 ? z : a + (z - a) * (1 - Math.exp(-ms / 190)))
      cam.current = { x: ease(from.x, want.x), y: ease(from.y, want.y) }
      const view: View = { x: Math.round(cam.current.x), y: Math.round(cam.current.y), w: size.w, h: size.h, k: size.k }
      const scene: Scene = { world: w, drawer: talk.current.drawer, lit: rim, still: calm, tap: tap.current, game }
      if (!w.xray || time < wipe) draw(g, art, view, scene)
      let taken: Rect[] = []
      if (w.xray || time < wipe) {
        draw(b, art, view, scene, true)
        const { x, y } = flight(talk.current.drawer, w.now), room = place('workshop').x
        if (numbers.current) taken = placeNumbers(numbers.current, view, size, edge, { x: room + 365 + x - HOME.x, y: STOREY + y - 1 }, c.done)
      }

      const layer = things.current
      if (layer) layer.style.transform = `translate(${-view.x * size.scale}px, ${-view.y * size.scale}px)`
      const [sign] = placeLabel(view, size)
      let covered = false
      if (sign) taken.push(sign)
      const her = layer?.querySelector<HTMLElement>(`[data-thing=${SPARKLE}]`)
      if (her && w.guest) for (const [k, v] of Object.entries(target(w.guest.box, size.scale))) her.style.setProperty(k, `${v}px`)
      // She is off, and her button goes: the focus stays among the things.
      if (her && !w.guest && document.activeElement === her) layer!.focus({ preventScroll: true })
      const say = bubble.current
      if (say && w.say) {
        const [x, y] = w.say.over
        const px = (x - view.x) * size.scale - say.offsetWidth / 2
        const left = Math.max(8, Math.min(size.width - say.offsetWidth - 8, px)), up = Math.max(56, (y - view.y) * size.scale - say.offsetHeight - 10)
        const words = { x: left, y: up, w: say.offsetWidth, h: say.offsetHeight }
        covered = !!sign && !apart(sign, words)
        taken.push(words)
        say.style.left = `${left}px`
        say.style.top = `${up}px`
        say.style.setProperty('--at', `${Math.round(Math.max(14, Math.min(say.offsetWidth - 18, (x - view.x) * size.scale - left - 2)))}px`)
      }
      // No label where words stand.
      if (tag.current) tag.current.style.visibility = covered ? 'hidden' : ''
      // Clear of everything else that is written.
      if (odds.current && (w.xray || time < wipe)) placeOdds(odds.current, view, size, edge, taken)

      // React only hears of changes, not of frames. Before his first step nothing is lit: that is the approved picture.
      setNear(w.mode === 'use' || w.walked === 0 ? null : nearest(w))
      setLine(w.say)
      setGuest((g) => (g && w.guest && g.label === w.guest.label ? g : w.guest))
      if (!w.guest) setPointed((q) => (q === SPARKLE ? null : q))
      setChance(p && oddsNow(p.game))
      setPaint(!!p && hasPaint(p.game))
      setXray(w.xray)
      setLog(talk.current.log)
      if (w.walked > 40) setMoved(true)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [art, size])

  useEffect(() => {
    const dirOf = (k: string): -1 | 1 | null =>
      k === 'ArrowLeft' || k === 'a' || k === 'A' ? -1 : k === 'ArrowRight' || k === 'd' || k === 'D' ? 1 : null
    const laneOf = (k: string): Lane | null =>
      k === 'ArrowUp' || k === 'w' || k === 'W' ? 'upper' : k === 'ArrowDown' || k === 's' || k === 'S' ? 'ground' : null
    /** Once he walks, Enter means what is near him, not what Tab or the mouse was on. */
    const own = () => { look.current = null; setPointed(null); shown.current.closePanel(false); dropFocus() }
    const down = (e: KeyboardEvent) => {
      const { page: reading, asking: open, lit: id } = shown.current
      if (reading || e.altKey || e.ctrlKey || e.metaKey) return
      const on = e.target instanceof Element ? e.target : null
      const dir = dirOf(e.key)
      if (dir) {
        e.preventDefault()
        if (!held.current.includes(dir)) { own(); held.current.push(dir) }
        return
      }
      const to = laneOf(e.key)
      if (to) {
        // In the robot's log these keys scroll.
        if (on?.closest('.robot-log') && e.key.startsWith('Arrow')) return
        e.preventDefault()
        if (!e.repeat) { own(); climb(world.current, to) }
      } else if (e.key === 'z' || e.key === 'Z') {
        if (!e.repeat) { shown.current.closePanel(false); setWhole((v) => !v) }
      } else if (e.key === 'x' || e.key === 'X') {
        if (!e.repeat) world.current.xray = !world.current.xray
      } else if (e.key === 'Escape') {
        if (open) { e.preventDefault(); shown.current.closePanel(true) }
      } else if ((e.key === 'Enter' || e.key === ' ') && !on?.closest('a, .robot-log, button:not(.house-thing)')) {
        e.preventDefault()
        if (id && !e.repeat && !open) { look.current = null; send(play.current?.game ?? null, world.current, id) }
      }
    }
    const up = (e: KeyboardEvent) => { const dir = dirOf(e.key); held.current = held.current.filter((d) => d !== dir) }
    const drop = () => { held.current = []; drag.current = null }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', drop)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', drop) }
  }, [])

  // Press the floor and he comes at once; keep the finger down and he follows it. On the map a tap also brings the near view back.
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || cam.current === null || (e.target as Element).closest('button, a')) return
    const x = cam.current.x + e.clientX / size.scale, y = cam.current.y + e.clientY / size.scale, lane = laneAt(x, y)
    if (size.map && !onHouse(x, y)) return
    look.current = null
    closePanel(false)
    // Ordered here and not only in the frame loop: a quick tap is over before the next frame.
    walkTo(world.current, x, lane)
    tap.current = { x: Math.round(world.current.goal!.x), y: top(lane) + FLOOR, at: world.current.now }
    if (size.map) { setWhole(false); return }
    drag.current = { x: e.clientX, y: e.clientY, from: performance.now() + 250 }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent) => { if (drag.current) drag.current = { ...drag.current, x: e.clientX, y: e.clientY } }
  const onUp = () => { drag.current = null }

  const use = (id: string, e: MouseEvent) => {
    if (e.detail > 0) dropFocus()
    if (asking) { closePanel(false); if (id === 'probe') return }
    look.current = null
    send(play.current?.game ?? null, world.current, id)
  }
  /** A switch of the page, pressed with a pointer, does not keep the Enter key. */
  const press = (e: MouseEvent, what: () => void) => { if (e.detail > 0) dropFocus(); what() }

  // For scripts/verify-house.mjs: read where he is, never written to by the page.
  useEffect(() => { Object.assign(window, { __house: { world: world.current, spot, talk: talk.current, game: () => play.current?.game, cam: () => cam.current, row: () => rowOf(world.current), scale: size.scale, whole: size.whole, map: size.map } }) }, [size])

  const nameOf = (s: Spot) => (paint && s.id === SEER.id ? PAINT : s.label)
  const label = lit === SPARKLE ? guest : lit ? spot(lit) : null
  const css: CSSProperties = { width: size.w * size.scale, height: size.h * size.scale, imageRendering: size.k > 1 || size.scale * (window.devicePixelRatio || 1) < 1 ? 'auto' : undefined }
  return (
    <>
      <div
        className="house" data-near={near ?? undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onFocus={(e) => setElsewhere(!e.target.matches('.house-thing, .house-things') && e.target.matches(':focus-visible'))} onBlur={() => setElsewhere(false)}
      >
        <h1 className="visually-hidden">A house to walk around: two floors, a garden and a flight of stairs</h1>
        <canvas ref={canvas} width={size.w * size.k} height={size.h * size.k} style={css} aria-hidden="true" />
        <div className={`house-xray${xray ? ' is-on' : ''}`}>
          <canvas ref={blueprint} width={size.w * size.k} height={size.h * size.k} style={css} aria-hidden="true" />
          {!size.map && art && <Numbers last={log.at(-1)} drawing={drawing} rooms={art.loaded} fps={fps} boxes={numbers} />}
          {!size.map && <Odds odds={chance} boxes={odds} />}
        </div>
        <div className="house-things" ref={things} tabIndex={-1}>
          {!size.map && all({ guest }).map((s) => {
            const { id, heard, box, room } = s
            return (
              <button
                key={id} type="button" className="house-thing" style={target(box, size.scale)} data-thing={id}
                aria-label={`${nameOf(s)}${heard ? ` ${heard}` : ''}, ${place(room).name}`}
                // Only a mouse that really moves: the picture also moves under one that rests.
                onPointerMove={(e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) setPointed(id) }}
                onPointerDown={() => setPointed(id)}
                onPointerUp={(e) => e.pointerType !== 'mouse' && setPointed(null)}
                onPointerCancel={() => setPointed(null)}
                onPointerLeave={() => setPointed((p) => (p === id ? null : p))}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { const [x, , w] = thing(world.current, id)?.box ?? box; look.current = { x: x + w / 2, row: top(place(room).lane) + FLOOR }; setPointed(id) } }}
                onBlur={() => setPointed((p) => (p === id ? null : p))}
                onClick={(e) => use(id, e)}
              />
            )
          })}
        </div>
        {label && <span ref={tag} className="house-label" aria-hidden="true">{nameOf(label)}{!asking && !elsewhere && <kbd>Enter</kbd>}</span>}
        <p ref={bubble} role="status" className={`house-line${line ? '' : ' is-quiet'}`}>{line?.text}</p>
        {window.location.protocol !== 'file:' && <a className="nav-btn house-back" href="/">← Back to the site</a>}
        <div className="house-switches">
          <button type="button" className="nav-btn house-switch" data-switch="xray" aria-pressed={xray} aria-keyshortcuts="X" onClick={(e) => press(e, () => { world.current.xray = !world.current.xray })}>X-ray</button>
          <button type="button" className="nav-btn house-switch" data-switch="whole" aria-pressed={whole} aria-keyshortcuts="Z" onClick={(e) => press(e, () => { closePanel(false); setWhole((v) => !v) })}>Whole house</button>
        </div>
        <p className={`house-hint${moved || asking || xray || size.map ? ' is-gone' : ''}`}>
          <span className="for-keys"><kbd>←</kbd> <kbd>→</kbd> walk <kbd>↑</kbd> <kbd>↓</kbd> stairs <kbd>Enter</kbd> use <kbd>Z</kbd> whole house <kbd>X</kbd> x-ray, or click where he should go</span>
          <span className="for-touch">Tap the floor to walk, tap a thing to use it</span>
        </p>
      </div>
      {asking && <RobotPanel panelRef={panel} log={log} room={panelRoom(size, xray)} upright={size.width < 600} onAsk={request} onOpen={(p) => openPage(p, inPanel())} onClose={() => closePanel(true)} />}
      {page && (page.kind === 'gallery' ? <GalleryPanel start={page.picture} onClose={() => setPage(null)} />
        : page.kind === 'seer' ? Seer.current && <Seer.current onClose={(guess) => { if (guess) setDrawing(guess); setPage(null) }} />
        : <Paper start={page} onClose={() => setPage(null)} />)}
    </>
  )
}
