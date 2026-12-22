import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { draw, loadArt, type Art, type Scene, type View } from './draw'
import { FLOOR, HEIGHT, place, STOREY, top, WALLS, WORLD, type Lane } from './layout.ts'
import { climb, goUse, nearest, newWorld, rowOf, spot, SPOTS, START, step, walkTo, type World } from './world.ts'

/** A screen shows at least this much of a room; a phone held upright follows him through it. */
const MIN_W = 165
const MIN_H = 250
/** The smallest finger target, in CSS px. */
const TOUCH = 44

/** Both floors, from the upper beam to the floor under his feet. */
const BOTH = STOREY + FLOOR + 30

/** Whole device pixels per art pixel, so every art pixel is the same size. The view of the whole house halves them, or takes fewer until both floors fit. */
function fit(width: number, height: number, whole: boolean) {
  const dpr = window.devicePixelRatio || 1
  const near = Math.max(1, Math.floor(Math.min((width * dpr) / MIN_W, (height * dpr) / MIN_H)))
  const scale = (whole ? Math.max(1, Math.min(Math.floor(near / 2), Math.floor((height * dpr) / BOTH))) : near) / dpr
  return { scale, w: Math.ceil(width / scale), h: Math.ceil(height / scale), whole }
}
type Size = ReturnType<typeof fit>

/** Where the camera wants to be for a point of interest at `x`: never past the ends of the picture. */
function aimX(x: number, w: number, still: boolean) {
  const span = WORLD.to - WORLD.from
  if (span <= w) return Math.round((span - w) / 2)
  if (still) {
    // Reduced motion, as he walks: fixed views side by side, and a cut from one to the next.
    // They overlap, so a tap near the edge of one always leads on to the next.
    const pages = Math.ceil((span - w) / (w - 56)) + 1
    const page = Math.min(pages - 1, Math.max(0, Math.floor((x / span) * pages)))
    return Math.round((page * (span - w)) / (pages - 1 || 1))
  }
  return Math.max(0, Math.min(span - w, x - w / 2))
}
/** The same for the row he stands on: one storey, or both of them with as much roof as fits. */
function aimY(row: number, { h, whole }: Size, still: boolean) {
  // With reduced motion the picture cuts to the upper floor when his head comes through it.
  if (whole) return Math.round(h > HEIGHT + 90 ? (HEIGHT - 90 - h) / 2 : Math.min(0, HEIGHT - h))
  const storey = still ? (row > FLOOR + 71 ? STOREY : 0) : row - FLOOR
  // A room's picture is 300 rows high. On an upright phone the room sits a little low, nearer the thumb.
  return storey + (300 - h) * (h > 300 ? 0.6 : 0.35)
}
/** The floor a finger points at; over the garden there is only one. */
const laneAt = (x: number, y: number): Lane => (y < STOREY && x > WALLS.left - 13 ? 'upper' : 'ground')

export function House() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const things = useRef<HTMLDivElement>(null)
  const bubble = useRef<HTMLParagraphElement>(null)
  const world = useRef<World>(newWorld())
  const held = useRef<(-1 | 1)[]>([])
  /** The finger that is down, and from when on he follows it: a quick tap means the place it hit, even if the camera cuts away under it. */
  const drag = useRef<{ x: number; y: number; from: number } | null>(null)
  const cam = useRef<{ x: number; y: number } | null>(null)
  const tap = useRef<Scene['tap']>(null)
  const [art, setArt] = useState<Art | null>(null)
  const [whole, setWhole] = useState(false)
  const [size, setSize] = useState(() => fit(window.innerWidth, window.innerHeight, false))
  /** What the camera shows until he moves: a thing reached with Tab, and at first the whole workshop where a screen can hold it. */
  const look = useRef(size.w < START.room.w ? null : { x: START.room.x + START.room.w / 2, row: STOREY + FLOOR })
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [pointed, setPointed] = useState<string | null>(null)
  const [near, setNear] = useState<string | null>(null)
  const [line, setLine] = useState<World['say']>(null)
  const [moved, setMoved] = useState(false)

  useEffect(() => { void loadArt().then(setArt) }, [])
  useEffect(() => {
    const onSize = () => setSize(fit(window.innerWidth, window.innerHeight, whole))
    onSize()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => setStill(motion.matches)
    window.addEventListener('resize', onSize)
    motion.addEventListener('change', onMotion)
    return () => { window.removeEventListener('resize', onSize); motion.removeEventListener('change', onMotion) }
  }, [whole])

  const lit = pointed ?? near
  const shown = useRef({ lit, still })
  shown.current = { lit, still }

  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g || !art) return
    let cut = true // Another scale is another picture: the camera cuts to it.
    let raf = 0
    let last = performance.now()
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame)
      const w = world.current
      // Never negative: the first frame's clock can be a little behind performance.now().
      const ms = Math.max(0, Math.min(50, time - last))
      last = time
      if (drag.current && cam.current && time > drag.current.from) {
        const x = cam.current.x + drag.current.x / size.scale
        walkTo(w, x, laneAt(x, cam.current.y + drag.current.y / size.scale))
      }
      step(w, ms, held.current.at(-1) ?? 0)
      if (w.mode !== 'stand') look.current = null

      // The camera leads him a little and settles without overshoot.
      const { lit: rim, still: calm } = shown.current
      const wantX = aimX(look.current?.x ?? w.x + (calm || w.mode !== 'walk' || w.lane === 'stairs' ? 0 : w.face * 18), size.w, calm && !look.current)
      const wantY = aimY(look.current?.row ?? rowOf(w), size, calm)
      const from = (!cut && cam.current) || { x: wantX, y: wantY }
      cut = false
      const ease = (a: number, b: number) => (calm || Math.abs(b - a) < 0.5 ? b : a + (b - a) * (1 - Math.exp(-ms / 190)))
      cam.current = { x: ease(from.x, wantX), y: ease(from.y, wantY) }
      const view: View = { x: Math.round(cam.current.x), y: Math.round(cam.current.y), w: size.w, h: size.h }
      draw(g, art, view, { world: w, lit: rim, still: calm, tap: tap.current })

      const layer = things.current
      if (layer) layer.style.transform = `translate(${-view.x * size.scale}px, ${-view.y * size.scale}px)`
      const b = bubble.current
      if (b && w.say) {
        const { box: [x, , bw], sayAt: y = 0 } = spot(w.say.who)
        const px = (x + bw / 2 - view.x) * size.scale - b.offsetWidth / 2
        b.style.left = `${Math.max(8, Math.min(window.innerWidth - b.offsetWidth - 8, px))}px`
        b.style.top = `${Math.max(56, (y - view.y) * size.scale - b.offsetHeight - 10)}px`
      }

      // React only hears of changes, not of frames.
      setNear(w.mode === 'use' || w.lane === 'stairs' ? null : nearest(w))
      setLine(w.say)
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
    const down = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const dir = dirOf(e.key)
      if (dir) {
        e.preventDefault()
        look.current = null
        // Once he walks, Enter means what is near him, not the button Tab was on.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        if (!held.current.includes(dir)) held.current.push(dir)
        return
      }
      const to = laneOf(e.key)
      if (to) {
        e.preventDefault()
        look.current = null
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        if (!e.repeat) climb(world.current, to)
      } else if (e.key === 'z' || e.key === 'Z') {
        if (!e.repeat) setWhole((on) => !on)
      } else if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof Element && e.target.closest('button, a'))) {
        e.preventDefault()
        const id = nearest(world.current)
        if (id && !e.repeat) goUse(world.current, id)
      }
    }
    const up = (e: KeyboardEvent) => { const dir = dirOf(e.key); held.current = held.current.filter((d) => d !== dir) }
    const drop = () => { held.current = []; drag.current = null }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', drop)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', drop) }
  }, [])

  // Press the floor and he comes at once; keep the finger down and he follows it.
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as Element).closest('button, a')) return
    look.current = null
    drag.current = { x: e.clientX, y: e.clientY, from: performance.now() + 250 }
    e.currentTarget.setPointerCapture(e.pointerId)
    if (cam.current === null) return
    // Ordered here and not only in the frame loop: a quick tap is over before the next frame.
    const x = cam.current.x + e.clientX / size.scale
    const lane = laneAt(x, cam.current.y + e.clientY / size.scale)
    walkTo(world.current, x, lane)
    tap.current = { x: Math.round(world.current.goal!.x), y: top(lane) + FLOOR, at: world.current.now }
  }
  const onMove = (e: PointerEvent) => { if (drag.current) drag.current = { ...drag.current, x: e.clientX, y: e.clientY } }
  const onUp = () => { drag.current = null }

  const use = (id: string, pointer: boolean) => {
    look.current = null
    goUse(world.current, id)
    if (pointer && document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  // For scripts/verify-house.mjs: read where he is, never written to by the page.
  useEffect(() => { Object.assign(window, { __house: { world: world.current, cam: () => cam.current, row: () => rowOf(world.current), scale: size.scale } }) }, [size])

  const label = lit ? spot(lit) : null
  return (
    <div className="house" data-near={near ?? undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <h1 className="visually-hidden">A house to walk around: two floors, a garden and a flight of stairs</h1>
      <canvas ref={canvas} width={size.w} height={size.h} style={{ width: size.w * size.scale, height: size.h * size.scale }} aria-hidden="true" />
      <div className="house-things" ref={things}>
        {SPOTS.map(({ id, label: name, box, room, lane }) => {
          const [x, y, w, h] = box
          const s = size.scale
          // Small things keep a finger-sized target round their middle.
          const width = Math.max(TOUCH, w * s)
          const height = Math.max(TOUCH, h * s)
          const style: CSSProperties = { left: (x + w / 2) * s - width / 2, top: (y + h / 2) * s - height / 2, width, height }
          return (
            <button
              key={id} type="button" className="house-thing" style={style} data-thing={id}
              aria-label={`${name}, ${place(room).name}`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(id)}
              onPointerDown={() => setPointed(id)}
              onPointerUp={(e) => e.pointerType !== 'mouse' && setPointed(null)}
              onPointerCancel={() => setPointed(null)}
              onPointerLeave={() => setPointed((p) => (p === id ? null : p))}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { look.current = { x: x + w / 2, row: top(lane) + FLOOR }; setPointed(id) } }}
              onBlur={() => setPointed((p) => (p === id ? null : p))}
              onClick={(e) => use(id, e.detail > 0)}
            />
          )
        })}
        {label && line?.who !== label.id && (
          <span className="house-label" aria-hidden="true" style={{
            left: (label.box[0] + label.box[2] / 2) * size.scale,
            top: label.box[1] * size.scale - 8,
          }}>
            {label.label}
            {near === label.id && <kbd>Enter</kbd>}
          </span>
        )}
      </div>
      <p ref={bubble} role="status" className={`house-line${line ? '' : ' is-quiet'}`}>{line?.text}</p>
      {window.location.protocol !== 'file:' && <a className="nav-btn house-back" href="/">← Back to the site</a>}
      <button type="button" className="nav-btn house-whole" aria-pressed={whole} aria-keyshortcuts="Z" onClick={() => setWhole((on) => !on)}>Whole house</button>
      <p className={`house-hint${moved ? ' is-gone' : ''}`}>
        <span className="for-keys"><kbd>←</kbd> <kbd>→</kbd> walk <kbd>↑</kbd> <kbd>↓</kbd> stairs <kbd>Enter</kbd> use <kbd>Z</kbd> whole house, or click where he should go</span>
        <span className="for-touch">Tap the floor to walk, tap a thing to use it</span>
      </p>
    </div>
  )
}
