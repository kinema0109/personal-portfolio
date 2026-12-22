import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { draw, loadArt, type Art, type Scene, type View } from './draw'
import { goUse, nearest, newWorld, ROOM, spot, SPOTS, step, walkTo, type Thing, type World } from './world'

/** A screen shows at least this much of the room; a phone held upright follows him through it. */
const MIN_W = 165
const MIN_H = 200
/** The smallest finger target, in CSS px. */
const TOUCH = 44

/** Whole device pixels per art pixel, so every art pixel is the same size. */
function fit(width: number, height: number) {
  const dpr = window.devicePixelRatio || 1
  const scale = Math.max(1, Math.floor(Math.min((width * dpr) / MIN_W, (height * dpr) / MIN_H))) / dpr
  return { scale, w: Math.ceil(width / scale), h: Math.ceil(height / scale) }
}

/** Where the camera wants to be for a point of interest at `x`: never past the edges of the finished part. */
function aim(x: number, w: number, still: boolean) {
  const span = ROOM.w
  if (span <= w) return Math.round((span - w) / 2)
  if (still) {
    // Reduced motion: fixed views side by side, and a cut from one to the next.
    // They overlap, so a tap near the edge of one always leads on to the next.
    const pages = Math.ceil((span - w) / (w - 56)) + 1
    const page = Math.min(pages - 1, Math.max(0, Math.floor((x / span) * pages)))
    return Math.round((page * (span - w)) / (pages - 1 || 1))
  }
  return Math.max(0, Math.min(span - w, x - w / 2))
}

export function House() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const things = useRef<HTMLDivElement>(null)
  const bubble = useRef<HTMLParagraphElement>(null)
  const world = useRef<World>(newWorld())
  const held = useRef<(-1 | 1)[]>([])
  const drag = useRef<number | null>(null)
  /** A thing reached with Tab: the camera shows it until he moves. */
  const look = useRef<number | null>(null)
  const cam = useRef<number | null>(null)
  const tap = useRef<Scene['tap']>(null)
  const [art, setArt] = useState<Art | null>(null)
  const [size, setSize] = useState(() => fit(window.innerWidth, window.innerHeight))
  const [still, setStill] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [pointed, setPointed] = useState<Thing | null>(null)
  const [near, setNear] = useState<Thing | null>(null)
  const [line, setLine] = useState<World['say']>(null)
  const [moved, setMoved] = useState(false)

  useEffect(() => { void loadArt().then(setArt) }, [])
  useEffect(() => {
    const onSize = () => setSize(fit(window.innerWidth, window.innerHeight))
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => setStill(motion.matches)
    window.addEventListener('resize', onSize)
    motion.addEventListener('change', onMotion)
    return () => { window.removeEventListener('resize', onSize); motion.removeEventListener('change', onMotion) }
  }, [])

  const lit = pointed ?? near
  const shown = useRef({ lit, still })
  shown.current = { lit, still }

  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g || !art) return
    let raf = 0
    let last = performance.now()
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame)
      const w = world.current
      // Never negative: the first frame's clock can be a little behind performance.now().
      const ms = Math.max(0, Math.min(50, time - last))
      last = time
      if (drag.current !== null && cam.current !== null) walkTo(w, cam.current + drag.current / size.scale)
      step(w, ms, held.current.at(-1) ?? 0)
      if (w.mode !== 'stand') look.current = null

      // On an upright phone the room sits a little low, nearer the thumb.
      // The camera leads him a little and settles without overshoot.
      const { lit: rim, still: calm } = shown.current
      const want = aim(look.current ?? w.x + (calm || w.mode !== 'walk' ? 0 : w.face * 18), size.w, calm)
      const from = cam.current ?? want
      cam.current = calm || Math.abs(want - from) < 0.5 ? want : from + (want - from) * (1 - Math.exp(-ms / 190))
      const view: View = { x: Math.round(cam.current), y: Math.round(ROOM.h / 2 - size.h * (size.h > 260 ? 0.55 : 0.5)), w: size.w, h: size.h }
      draw(g, art, view, { world: w, lit: rim, still: calm, tap: tap.current })

      const layer = things.current
      if (layer) layer.style.transform = `translate(${-view.x * size.scale}px, ${-view.y * size.scale}px)`
      const b = bubble.current
      if (b && w.say) {
        const [x, top, bw] = spot(w.say.who).box
        const y = w.say.who === 'sparxie' ? 60 : top // She says it from the top of the ladder.
        const px = (x + bw / 2 - view.x) * size.scale - b.offsetWidth / 2
        b.style.left = `${Math.max(8, Math.min(window.innerWidth - b.offsetWidth - 8, px))}px`
        b.style.top = `${Math.max(56, (y - view.y) * size.scale - b.offsetHeight - 10)}px`
      }

      // React only hears of changes, not of frames.
      setNear(w.mode === 'use' ? null : nearest(w))
      setLine(w.say)
      if (w.walked > 40) setMoved(true)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [art, size])

  useEffect(() => {
    const dirOf = (k: string): -1 | 1 | null =>
      k === 'ArrowLeft' || k === 'a' || k === 'A' ? -1 : k === 'ArrowRight' || k === 'd' || k === 'D' ? 1 : null
    const down = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const dir = dirOf(e.key)
      if (dir) {
        e.preventDefault()
        look.current = null
        // Once he walks, Enter means what is near him, not the button Tab was on.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        if (!held.current.includes(dir)) held.current.push(dir)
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
    drag.current = e.clientX
    e.currentTarget.setPointerCapture(e.pointerId)
    if (cam.current === null) return
    // Ordered here and not only in the frame loop: a quick tap is over before the next frame.
    const x = cam.current + e.clientX / size.scale
    walkTo(world.current, x)
    tap.current = { x: Math.round(x), at: world.current.now }
  }
  const onMove = (e: PointerEvent) => { if (drag.current !== null) drag.current = e.clientX }
  const onUp = () => { drag.current = null }

  const use = (id: Thing, pointer: boolean) => {
    look.current = null
    goUse(world.current, id)
    if (pointer && document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  // For scripts/verify-house.mjs: read where he is, never written to by the page.
  useEffect(() => { Object.assign(window, { __house: { world: world.current, cam: () => cam.current, scale: size.scale } }) }, [size])

  const label = lit ? spot(lit) : null
  return (
    <div className="house" data-near={near ?? undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <h1 className="visually-hidden">A house to walk around: the miniature painting workshop</h1>
      <canvas ref={canvas} width={size.w} height={size.h} style={{ width: size.w * size.scale, height: size.h * size.scale }} aria-hidden="true" />
      <div className="house-things" ref={things}>
        {SPOTS.map(({ id, label: name, box }) => {
          const [x, y, w, h] = box
          const s = size.scale
          // Small things keep a finger-sized target round their middle.
          const width = Math.max(TOUCH, w * s)
          const height = Math.max(TOUCH, h * s)
          const style: CSSProperties = { left: (x + w / 2) * s - width / 2, top: (y + h / 2) * s - height / 2, width, height }
          return (
            <button
              key={id} type="button" className="house-thing" style={style} data-thing={id}
              aria-label={`${name}, workshop`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(id)}
              onPointerDown={() => setPointed(id)}
              onPointerUp={(e) => e.pointerType !== 'mouse' && setPointed(null)}
              onPointerCancel={() => setPointed(null)}
              onPointerLeave={() => setPointed((p) => (p === id ? null : p))}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { look.current = x + w / 2; setPointed(id) } }}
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
      <p className={`house-hint${moved ? ' is-gone' : ''}`}>
        <span className="for-keys"><kbd>←</kbd> <kbd>→</kbd> walk <kbd>Enter</kbd> use, or click where he should go</span>
        <span className="for-touch">Tap the floor to walk, tap a thing to use it</span>
      </p>
    </div>
  )
}
