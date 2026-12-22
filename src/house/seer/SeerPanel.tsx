import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { useLocale } from '../../i18n/LocaleProvider'
import back from './back.png'
import drawings from './drawings.json'
import { guessing, type Guess, type Point, type Stroke } from './guess.ts'
import { follow, newMind, percent, pose, REST, restless, says, shareOf, type Pose } from './mind.ts'
import { SCALES, WEIGHTS, WORDS } from './net.ts'
import { CORNER, fit, INK, ink, onSheet, SHEET, UPRIGHT, upTo, type Fit } from './sheet.ts'
import './seer.css'
import atlas from './sprites.png'
import at from './sprites.json'

/** He guesses at most this often, in ms, and draws one himself in this time. */
const EVERY = 100, DRAWS = 2000
/** After so many ms of thinking he lets the page draw, and goes on. */
const SLICE = 5
const KB = Math.round((WEIGHTS.length + SCALES.length) / 1000)
const HINT = 'Draw one of these. He guesses while you draw.'

const measure = () => fit(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1)
const load = (src: string) => new Promise<HTMLImageElement>((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src })

/** The visitor draws, the Seer guesses: a small network that runs right here. A dialog like the site's other pages in the house. `onClose` hears his last guess, e.g. `cat 71%`. */
export function SeerPanel({ onClose }: { onClose: (guess: string | null) => void }) {
  const { text } = useLocale().content
  const dialog = useRef<HTMLDialogElement>(null)
  const scene = useRef<HTMLCanvasElement>(null)
  const sheet = useRef<HTMLCanvasElement>(null)
  const [art, setArt] = useState<{ back: HTMLImageElement; atlas: HTMLImageElement } | null>(null)
  const [size, setSize] = useState<Fit>(measure)
  const strokes = useRef<Point[][]>([])
  /** Whose hand is at work: the pointer that is down, and the running or finished drawing of the data set. */
  const hand = useRef<number | null>(null)
  /** Where the sheet lies while the hand is down; asking anew at every point would lay the page out each time. */
  const lies = useRef({ left: 0, top: 0 })
  const his = useRef<{ stop: () => void } | null>(null)
  const mind = useRef(newMind())
  const thought = useRef<{ guesses: Guess[]; fresh: boolean; last: number; timer: number; rest: number }>({ guesses: [], fresh: false, last: -Infinity, timer: 0, rest: 0 })
  const [view, setView] = useState({ bars: [] as { word: string; share: number }[], line: says(mind.current, false), pose: 'watch' as Pose })
  /** For a screen reader, once the hand rests. */
  const [heard, setHeard] = useState('')
  const last = useRef<string | null>(null)
  const close = () => onClose(last.current)

  useEffect(() => {
    const d = dialog.current, t = thought.current, onSize = () => setSize(measure())
    d?.showModal()
    void Promise.all([load(back), load(atlas)]).then(([b, a]) => setArt({ back: b, atlas: a }), console.error)
    window.addEventListener('resize', onSize)
    return () => { window.removeEventListener('resize', onSize); his.current?.stop(); clearTimeout(t.timer); clearTimeout(t.rest); d?.close() }
  }, [])

  const show = useCallback((resting: boolean) => {
    const m = mind.current, { guesses } = thought.current
    const [first] = m.shown
    if (first) last.current = `${first} ${percent(shareOf(guesses, first))}%`
    setView({ bars: m.shown.map((word) => ({ word, share: shareOf(guesses, word) })), line: says(m, resting), pose: pose(m, resting) })
  }, [])
  const think = useCallback(() => {
    const t = thought.current
    if (t.timer) return
    let line = 0
    const done = (now: number) => {
      t.timer = 0; t.last = now
      follow(mind.current, t.guesses, line, now)
      show(false)
      if (t.fresh || restless(mind.current)) think()
    }
    t.timer = window.setTimeout(() => {
      const began = performance.now()
      line = strokes.current.length
      if (!t.fresh) { done(began); return }
      t.fresh = false
      const work = guessing(strokes.current)
      const go = () => {
        const from = performance.now()
        for (let step = work.next(); ; step = work.next()) {
          if (step.done) { t.guesses = step.value; done(began); return }
          if (performance.now() - from > SLICE) { t.timer = window.setTimeout(go); return }
        }
      }
      go()
    }, Math.max(0, t.last + EVERY - performance.now()))
  }, [show])
  /** There is new ink, or none any more. */
  const inked = useCallback(() => {
    const t = thought.current
    t.fresh = true
    clearTimeout(t.rest)
    t.rest = window.setTimeout(() => {
      show(true)
      setHeard(mind.current.shown.length ? last.current! : '')
    }, REST)
    think()
  }, [show, think])

  const blank = useCallback(() => {
    const g = sheet.current?.getContext('2d'), [x, y, w, h] = at.sheet
    if (g && art) g.drawImage(art.atlas, x, y, w, h, 0, 0, w, h)
  }, [art])
  const line = (a: Point, b: Point) => {
    const g = sheet.current?.getContext('2d')
    if (!g) return
    g.fillStyle = INK
    ink(a, b, (x, y) => g.fillRect(x, y, 2, 2))
  }
  const paint = useCallback((all: readonly Stroke[]) => {
    blank()
    for (const s of all) s.forEach((p, i) => line(s[Math.max(0, i - 1)], p))
  }, [blank])
  const clear = () => {
    his.current?.stop(); his.current = null
    hand.current = null
    strokes.current = []
    blank(); inked()
  }

  // His corner, or on an upright phone the strip of wall he looks over the sheet from.
  useEffect(() => {
    const g = scene.current?.getContext('2d')
    if (!g || !art) return
    const put = (name: keyof typeof at, dx: number, dy: number) => { const [x, y, w, h, px, py] = at[name]; g.drawImage(art.atlas, x, y, w, h, px + dx, py + dy, w, h) }
    if (size.upright) {
      g.drawImage(art.back, 0, 0, UPRIGHT.w, UPRIGHT.wall, 0, 0, UPRIGHT.w, UPRIGHT.wall)
      put(view.pose, view.pose === 'away' ? -12 : -20, -38)
      const [, , , h, , y] = at.sheet, under = UPRIGHT.h - UPRIGHT.wall - h
      g.drawImage(art.back, 104, y + h, UPRIGHT.w, under, 0, UPRIGHT.wall + h, UPRIGHT.w, under)
      if (view.pose === 'beard') put('brush', -104, UPRIGHT.wall - y)
    } else {
      g.drawImage(art.back, 0, 0)
      if (view.pose === 'beard') put('brush', 0, 0)
      put(view.pose, 0, 0)
    }
  }, [art, size, view.pose])
  // Another size is another canvas, and what is on the sheet stays.
  useEffect(() => { paint(strokes.current) }, [paint, size])

  const point = (e: { clientX: number; clientY: number }): Point => {
    const r = lies.current
    return [Math.max(1, Math.min(SHEET.w - 1, (e.clientX - r.left) / size.unit)), Math.max(1, Math.min(SHEET.h - 1, (e.clientY - r.top) / size.unit))]
  }
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || hand.current !== null) return
    // The visitor's own drawing begins on a clean sheet.
    if (his.current) clear()
    hand.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    lies.current = e.currentTarget.getBoundingClientRect()
    const p = point(e)
    strokes.current.push([p]); line(p, p); inked()
  }
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== hand.current) return
    const s = strokes.current.at(-1)!, all = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const c of all.length ? all : [e]) {
      const p = point(c), last = s[s.length - 1]
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.25) continue
      s.push(p); line(last, p); inked()
    }
  }
  const onUp = (e: PointerEvent) => { if (e.pointerId === hand.current) hand.current = null }

  const before = useRef(-1)
  const drawOne = () => {
    clear()
    const all: number[][][] = Object.values(drawings).flat()
    // Never the same one twice in a row.
    const n = Math.floor(Math.random() * (all.length - 1)), pick = before.current >= 0 && n >= before.current ? n + 1 : n, next = onSheet(all[pick])
    before.current = pick
    let raf = 0
    his.current = { stop: () => cancelAnimationFrame(raf) }
    const start = performance.now(), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const step = (now: number) => {
      const share = still ? 1 : Math.max(0, Math.min(1, (now - start) / DRAWS))
      strokes.current = upTo(next, share).map((s) => [...s])
      paint(strokes.current); inked()
      if (share < 1) raf = requestAnimationFrame(step)
    }
    step(start)
  }

  const box = size.upright ? UPRIGHT : CORNER, [, , , , x, y] = at.sheet, u = size.unit
  const css = (left: number, top: number, w: number, h: number): CSSProperties => ({ left: left * u, top: top * u, width: w * u, height: h * u })
  return (
    <dialog
      ref={dialog} className="house-dialog seer-dialog" aria-labelledby="seer-title"
      onCancel={(e) => { e.preventDefault(); close() }}
      onClick={(e) => { if (e.target === e.currentTarget) close() }}
    >
      <div className="house-dialog-bar">
        <h2 id="seer-title" className="speaker">The Seer guesses</h2>
        <button type="button" className="btn house-close" onClick={close}>{text.ui.gallery.close}</button>
      </div>
      <div className={`seer-body${size.upright ? ' is-upright' : ''}${view.bars.length ? '' : ' is-blank'}`} style={{ '--u': `${u}px` } as CSSProperties}>
        <div className="seer-picture" style={{ width: box.w * u, height: box.h * u }}>
          <canvas ref={scene} width={box.w} height={box.h} style={css(0, 0, box.w, box.h)} aria-hidden="true" />
          <canvas
            ref={sheet} className="seer-sheet" width={SHEET.w} height={SHEET.h} style={size.upright ? css(0, UPRIGHT.wall, SHEET.w, SHEET.h) : css(x, y, SHEET.w, SHEET.h)}
            role="img" aria-label={HINT} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          />
          <p className="house-line seer-says">{view.line.split(/(?<=\.) /).map((s, i) => <Fragment key={i}>{i > 0 && ' '}<span>{s}</span></Fragment>)}</p>
        </div>
        <ol className={`seer-bars${view.bars.length ? '' : ' is-empty'}`}>
          {[0, 1, 2].map((i) => {
            const bar = view.bars[i]
            return <li key={i}><span>{bar?.word}</span><i><b style={{ transform: `scaleX(${bar?.share ?? 0})` }} /></i><span>{bar && `${percent(bar.share)}%`}</span></li>
          })}
        </ol>
        <div className="seer-do">
          <button type="button" className="btn" onClick={clear}>Clear the sheet</button>
          <button type="button" className="btn" onClick={drawOne}>Draw one for me</button>
        </div>
        <div className="seer-ask">
          <p>{HINT}</p>
          <p className="seer-words">{WORDS.map((w) => w.replace(' ', '\u00a0')).join(', ')}</p>
        </div>
        <div className="seer-notes">
          <p>A small neural network: {WORDS.length} words, {KB} KB, in your browser. Your drawing stays here.</p>
          <p><a href="https://github.com/googlecreativelab/quickdraw-dataset" target="_blank" rel="noopener">Learned from Google&apos;s Quick, Draw! drawings, CC BY 4.0.</a></p>
        </div>
      </div>
      <p className="visually-hidden" role="status">{heard}</p>
    </dialog>
  )
}
