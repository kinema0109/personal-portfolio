import { useEffect, useRef, type RefObject } from 'react'
import { ContactIcon } from '../components/ContactIcon'
import { useLocale } from '../i18n/LocaleProvider'
import type { Page } from './pages.ts'
import { REQUESTS, type Entry, type Result } from './robot.ts'

/** CSS px the panel needs on an upright phone for all it has with an answer of 80 px, and without an answer. */
const ALL = 360, BARE = 276

/** The robot's requests and its log, along the bottom of the screen like the home page's dialogue box. No modal: the visitor's own next step closes it. */
export function RobotPanel({ log, room, upright, panelRef, onAsk, onOpen, onClose }: {
  log: readonly Entry[]
  /** The height it may take without covering the robot or the cabinet, in CSS px. */
  room: number
  /** On a phone held upright. */
  upright: boolean
  panelRef: RefObject<HTMLElement | null>
  onAsk: (request: number) => void
  onOpen: (page: Page) => void
  onClose: () => void
}) {
  const { text } = useLocale().content
  const calls = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const asks = useRef<HTMLUListElement>(null)
  const asked = useRef(0)
  // With too little room for everything: before the first answer no empty box, after it the requests in one row and no note.
  const tight = upright && room < ALL, bare = tight && log.length === 0, row = tight && (!bare || room < BARE)
  useEffect(() => { first.current?.focus({ preventScroll: true }) }, [])
  // The newest call in view: its end, or its beginning if it is longer than the log.
  useEffect(() => {
    const box = calls.current, last = box?.lastElementChild
    if (!box || !(last instanceof HTMLElement)) return
    box.scrollTop = Math.min(last.offsetTop, box.scrollHeight - box.clientHeight)
  }, [log])
  // The one just asked at the left of the row, the next cut by its edge.
  useEffect(() => {
    const list = asks.current, own = list?.children[asked.current]
    if (row && list && own instanceof HTMLElement) list.scrollLeft = own.offsetLeft - list.offsetLeft - 4
  }, [log, row])
  return (
    <section ref={panelRef} className={`dialogue robot-panel${bare ? ' is-bare' : ''}${row ? ' is-row' : ''}`} aria-labelledby="robot-title" style={{ maxHeight: room, height: row ? room : undefined }}>
      <h2 id="robot-title" className="speaker">Ask the robot</h2>
      <button type="button" className="btn house-close" onClick={onClose}>{text.ui.gallery.close}</button>
      {/* Browsers leave a request that is cut by the row's edge where it is when Tab reaches it. */}
      <ul ref={asks} className="robot-asks" onFocus={(e) => { if (row) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }}>
        {REQUESTS.map(({ label }, i) => (
          <li key={label}><button ref={i === 0 ? first : undefined} type="button" className="choice" data-ask={i} onClick={() => { asked.current = i; onAsk(i) }}><span className="choice-label">{label}</span></button></li>
        ))}
      </ul>
      {/* With a tab stop, so the keys can scroll it. */}
      <div ref={calls} className="robot-log" role="log" aria-labelledby="robot-title" tabIndex={bare ? -1 : 0}>
        {log.map(({ id, call, line, time, result }) => (
          <div key={id} className="robot-call">
            <p><code>{call}</code></p>
            {result && <div className="robot-line"><Found result={result} line={line} onOpen={onOpen} /><span className="robot-time">{time}</span></div>}
            {result?.fn === 'list_skills' && <ul className="robot-skills">{result.found.map((s) => <li key={s.name}><b>{s.name}</b> {text.ui.cv.usedIn(s.projects.join(' · '))}</li>)}</ul>}
          </div>
        ))}
      </div>
      <p className="robot-note">Six plain functions over this site&apos;s own data. No AI model is called.</p>
    </section>
  )
}

/** The result line; what it names can be opened right there. */
function Found({ result, line, onOpen }: { result: Result; line: string; onOpen: (page: Page) => void }) {
  const button = (label: string, page: Page) => <button key={label} type="button" className="btn" onClick={() => onOpen(page)}>{label}</button>
  if (result.fn === 'find_projects' && result.found.length > 0) return <><span>{line.split(':')[0]}:</span>{result.found.map((p) => button(p.name, { kind: 'project', id: p.id }))}</>
  if (result.fn === 'open_case' && result.found) return button(line, { kind: 'case', id: result.found.id })
  if (result.fn === 'get_cv') return button(line, { kind: 'cv' })
  if (result.fn === 'contact') return <>{result.found.map((c) => <a key={c.id} className="contact-link" href={c.href} target={c.id === 'email' ? undefined : '_blank'} rel="noopener"><ContactIcon id={c.id} />{c.name}</a>)}</>
  return <span>{line}</span>
}
