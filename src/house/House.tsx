import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { CvPanel } from '../components/CvPanel'
import { GalleryPanel } from '../components/GalleryPanel'
import { ProjectDetail } from '../components/ProjectDetail'
import type { ProjectId } from '../content/types'
import { SLIME_TIMING } from '../art/Slime'
import { useZombie } from '../hooks/useZombie'
import { useWalker } from '../hooks/useWalker'
import { useLocale } from '../i18n/LocaleProvider'
import { draw, HOUSE, loadArt, type Art, type Scene, type View } from './draw'
import { DOOR, goUse, nearest, newWorld, roomOf, SPARKLE_FLOOR, spot, SPOTS, step, walkTo, type PanelId, type Thing, type World } from './world'

/** A screen shows at least this much of a room; a phone held upright gets one room, never two halves. */
const MIN_W = 165
const MIN_H = 200
/** Below this many units across, the camera stays inside the room he is in. */
const ONE_ROOM = 220
/** The smallest finger target, in CSS px. */
const TOUCH = 44

/** Whole device pixels per art pixel, so every art pixel is the same size. */
function fit(width: number, height: number) {
  const dpr = window.devicePixelRatio || 1
  const scale = Math.max(1, Math.floor(Math.min((width * dpr) / MIN_W, (height * dpr) / MIN_H))) / dpr
  return { scale, w: Math.ceil(width / scale), h: Math.ceil(height / scale) }
}

/** Where the camera wants to be for a point of interest at `x`. */
function aim(x: number, w: number, still: boolean) {
  const narrow = w < ONE_ROOM
  const inStudy = roomOf(x) === 'study'
  const left = (narrow || still) && !inStudy ? DOOR - 4 : HOUSE.left
  const right = (narrow || still) && inStudy ? DOOR + 8 : HOUSE.right
  const span = right - left
  if (span <= w) return Math.round((left + right - w) / 2)
  if (still) {
    // Reduced motion: fixed views side by side in each room, and a cut from one to the next.
    // They overlap, so a tap near the edge of one always leads on to the next.
    const pages = Math.ceil((span - w) / (w - 56)) + 1
    const page = Math.min(pages - 1, Math.max(0, Math.floor(((x - left) / span) * pages)))
    return Math.round(left + (page * (span - w)) / (pages - 1 || 1))
  }
  return Math.max(left, Math.min(right - w, x - w / 2))
}

/** Near the doorway, a screen that shows one room at a time takes a press as "go through". */
function through(x: number, from: number, oneRoom: boolean) {
  if (!oneRoom || Math.abs(x - DOOR) > 26) return x
  return roomOf(from) === 'study' ? DOOR + 32 : DOOR - 32
}

const typing = () => document.querySelector('dialog[open]') !== null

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
  const [dollDown, setDollDown] = useState(false)
  const [moved, setMoved] = useState(false)
  const [panel, setPanel] = useState<PanelId | null>(null)
  const zombie = useZombie('night')
  const slime = useWalker(true, SLIME_TIMING)
  const passers = useRef({ zombie: null as number | null, slime: null as number | null })
  useEffect(() => { passers.current.zombie = zombie === null ? null : world.current.now }, [zombie])
  useEffect(() => { passers.current.slime = slime === null ? null : world.current.now }, [slime])

  // LocaleProvider writes the site's own title on mount; this page is not the site.
  useEffect(() => { void loadArt().then((loaded) => { setArt(loaded); document.title = 'A house to walk around (trial)' }) }, [])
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
      const open = typing()
      if (open) { held.current = []; drag.current = null }
      if (drag.current !== null && cam.current !== null) walkTo(w, through(cam.current + drag.current / size.scale, w.x, size.w < ONE_ROOM || shown.current.still))
      const push = held.current.at(-1) ?? 0
      // An open panel stops the house, so nothing moves behind the reader.
      if (!open) step(w, ms, push)
      if (w.mode !== 'stand' && w.mode !== 'seated') look.current = null

      // On an upright phone the room sits a little low, nearer the thumb.
      // The camera leads him a little and settles without overshoot.
      const { lit: rim, still: calm } = shown.current
      const want = aim(look.current ?? w.x + (calm || w.mode !== 'walk' ? 0 : w.face * 18), size.w, calm)
      const from = cam.current ?? want
      cam.current = calm || Math.abs(want - from) < 0.5 ? want : from + (want - from) * (1 - Math.exp(-ms / 190))
      const view: View = { x: Math.round(cam.current), y: Math.round(69 - size.h * (size.h > 260 ? 0.57 : 0.5)), w: size.w, h: size.h }
      draw(g, art, view, { world: w, lit: rim, still: calm, arrow: size.w < ONE_ROOM, ...passers.current, tap: tap.current })

      const layer = things.current
      if (layer) layer.style.transform = `translate(${-view.x * size.scale}px, ${-view.y * size.scale}px)`
      const b = bubble.current
      if (b && w.say) {
        const doll = w.say.who === 'sparkle' && w.sparkle.on === 'floor'
        const [x, y, bw] = w.say.who === 'tho' ? [w.x - 12, 46, 24] : doll ? [SPARKLE_FLOOR.x, SPARKLE_FLOOR.y, 17] : w.say.who === 'sparxie' ? [390, 20, 17] : spot(w.say.who).box
        const px = (x + bw / 2 - view.x) * size.scale - b.offsetWidth / 2
        b.style.left = `${Math.max(8, Math.min(window.innerWidth - b.offsetWidth - 8, px))}px`
        b.style.top = `${Math.max(56, (y - view.y) * size.scale - b.offsetHeight - 10)}px`
      }

      if (w.wantsPanel) { setPanel(w.wantsPanel); w.wantsPanel = null }
      // React only hears of changes, not of frames.
      setNear(w.mode === 'stand' || w.mode === 'seated' || w.mode === 'walk' ? nearest(w) : null)
      setLine(w.say)
      setDollDown(w.sparkle.on === 'floor')
      if (w.walked > 40) setMoved(true)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [art, size])

  useEffect(() => {
    const dirOf = (k: string): -1 | 1 | null =>
      k === 'ArrowLeft' || k === 'a' || k === 'A' ? -1 : k === 'ArrowRight' || k === 'd' || k === 'D' ? 1 : null
    const down = (e: KeyboardEvent) => {
      if (typing() || e.altKey || e.ctrlKey || e.metaKey) return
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
    if (e.button !== 0 || (e.target as Element).closest('button, a, dialog')) return
    look.current = null
    drag.current = e.clientX
    e.currentTarget.setPointerCapture(e.pointerId)
    if (cam.current === null) return
    // Ordered here and not only in the frame loop: a quick tap is over before the next frame.
    const x = cam.current + e.clientX / size.scale
    walkTo(world.current, through(x, world.current.x, size.w < ONE_ROOM || still))
    tap.current = { x: Math.round(x), at: world.current.now }
  }
  const onMove = (e: PointerEvent) => { if (drag.current !== null) drag.current = e.clientX }
  const onUp = () => { drag.current = null }

  const use = (id: Thing, pointer: boolean) => {
    look.current = null
    goUse(world.current, id)
    if (pointer && document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
  const close = useCallback(() => setPanel(null), [])

  // For scripts/verify-house.mjs: read where he is, never written to by the page.
  useEffect(() => { Object.assign(window, { __house: { world: world.current, cam: () => cam.current, scale: size.scale } }) }, [size])

  const label = lit ? spot(lit) : null
  return (
    <div className="house" data-near={near ?? undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <h1 className="visually-hidden">A house to walk around: the study and the miniature painting workshop</h1>
      <canvas ref={canvas} width={size.w} height={size.h} style={{ width: size.w * size.scale, height: size.h * size.scale }} aria-hidden="true" />
      <div className="house-things" ref={things}>
        {SPOTS.map(({ id, label: name, box, room }) => {
          const [x, y, w, h] = id === 'sparkle' && dollDown ? [SPARKLE_FLOOR.x, SPARKLE_FLOOR.y, 17, 18] : box
          const s = size.scale
          // Small things keep a finger-sized target round their middle.
          const width = Math.max(TOUCH, w * s)
          const height = Math.max(TOUCH, h * s)
          const style: CSSProperties = { left: (x + w / 2) * s - width / 2, top: (y + h / 2) * s - height / 2, width, height }
          return (
            <button
              key={id} type="button" className="house-thing" style={style} data-thing={id}
              aria-label={`${name}, ${room}`}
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
            left: (label.id === 'sparkle' && dollDown ? SPARKLE_FLOOR.x + 8 : label.box[0] + label.box[2] / 2) * size.scale,
            top: (label.id === 'sparkle' && dollDown ? SPARKLE_FLOOR.y : label.box[1]) * size.scale - 8,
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
      {panel === 'album' && <GalleryPanel onClose={close} />}
      {(panel === 'projects' || panel === 'profile') && <PaperPanel start={panel} onClose={close} />}
    </div>
  )
}

/** The site's own project list, project page and profile, in a dialog over the room. */
function PaperPanel({ start, onClose }: { start: 'projects' | 'profile'; onClose: () => void }) {
  const { content } = useLocale()
  const { text } = content
  const [project, setProject] = useState<ProjectId | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])
  const title = text.choices.archive
  return (
    <dialog ref={ref} className="house-dialog" aria-label={start === 'projects' ? title : text.ui.hotspots.drawer}
      onCancel={(e) => { e.preventDefault(); if (project) setProject(null); else onClose() }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="house-dialog-bar">
        {project && <button type="button" className="btn" onClick={() => setProject(null)}>← {text.ui.back}</button>}
        <button type="button" className="btn house-dialog-close" onClick={onClose}>{text.ui.gallery.close}</button>
      </div>
      <div className="doc" key={project ?? start}>
        {project ? <ProjectDetail project={content.getProject(project)} />
          : start === 'profile' ? <CvPanel onOpenProject={setProject} />
          : (
            <section className="paper">
              <h2 className="paper-title">{title}</h2>
              <ul className="house-projects">
                {content.projects.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="link-btn" onClick={() => setProject(p.id)}>{p.name}</button>{' '}
                    <span className="meta">{p.company} · {p.outcome}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
      </div>
    </dialog>
  )
}
