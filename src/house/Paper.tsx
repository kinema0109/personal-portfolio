import { useEffect, useRef, useState } from 'react'
import { CaseStudyPanel } from '../components/CaseStudyPanel'
import { CvPanel } from '../components/CvPanel'
import { ContactIcon } from '../components/ContactIcon'
import { ProjectDetail } from '../components/ProjectDetail'
import { CASES, type CaseId } from '../content/caseDiagrams'
import { site } from '../content/site'
import type { ProjectId } from '../content/types'
import { useLocale } from '../i18n/LocaleProvider'
import type { Page } from './pages.ts'
import { contact } from './robot.ts'

/** The site's own project list, project page, CV, contact links and case studies, in a dialog over the room. */
export function Paper({ start, onClose }: { start: Exclude<Page, { kind: 'gallery' | 'seer' }>; onClose: () => void }) {
  const { content } = useLocale()
  const { text } = content
  const [page, setPage] = useState(start)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])
  // A new page begins at its top.
  useEffect(() => { ref.current?.scrollTo(0, 0) }, [page])
  const openProject = (id: ProjectId) => setPage({ kind: 'project', id })
  const title = { projects: text.choices.archive, cv: text.ui.hotspots.drawer, contact: text.ui.topbar.contactTitle, project: page.kind === 'project' ? content.getProject(page.id).name : '', case: page.kind === 'case' ? text.cases[page.id].title : '' }[page.kind]
  return (
    <dialog
      ref={ref} className="house-dialog" aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="house-dialog-bar">
        {page !== start && <button type="button" className="btn" onClick={() => setPage(start)}>← {text.ui.back}</button>}
        {/* Opened from disk a browser shows the file instead of saving it: then beside the house, not in its place. */}
        {page.kind === 'cv' && <a className="nav-btn nav-cv" href={site.cv.file} download={site.cv.downloadName} target="_blank" rel="noopener">{text.ui.topbar.cvLabel}</a>}
        <button type="button" className="btn house-close" onClick={onClose}>{text.ui.gallery.close}</button>
      </div>
      <div className="doc">
        {page.kind === 'project' && <ProjectDetail project={content.getProject(page.id)} />}
        {page.kind === 'cv' && <CvPanel onOpenProject={openProject} />}
        {page.kind === 'case' && <Case id={page.id} />}
        {page.kind === 'contact' && (
          <section className="paper">
            <h2 className="paper-title">{title}</h2>
            <ul className="contact-links">
              {contact().map((c) => (
                <li key={c.id}><a className="contact-link" href={c.href} target={c.id === 'email' ? undefined : '_blank'} rel="noopener"><ContactIcon id={c.id} />{c.name}</a></li>
              ))}
            </ul>
          </section>
        )}
        {page.kind === 'projects' && (
          <section className="paper">
            <h2 className="paper-title">{title}</h2>
            <ul className="house-projects">
              {content.projects.map((p) => (
                <li key={p.id}>
                  <button type="button" className="link-btn" onClick={() => openProject(p.id)}>{p.name}</button>{' '}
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

/** A case study: the site's diagram, and below it the story's lines for the step it lights. */
function Case({ id }: { id: CaseId }) {
  const { text } = useLocale().content
  const [step, setStep] = useState(0)
  const last = CASES[id].focus.length - 1
  // Never really disabled: a button that disables itself under the finger or the focus loses it.
  const turn = (by: number) => ({ 'aria-disabled': step + by < 0 || step + by > last, onClick: () => setStep(Math.max(0, Math.min(last, step + by))) })
  return (
    <>
      <CaseStudyPanel caseId={id} step={step} />
      <div className="house-steps">
        {/* All steps share one place as high as the longest, so the buttons below stay where they are. */}
        <div className="house-lines" aria-live="polite">
          {text.story[id].map((lines, i) => (
            <div key={i} className={i === step ? 'is-on' : undefined} aria-hidden={i !== step}>{lines.map((l) => <p key={l}>{l}</p>)}</div>
          ))}
        </div>
        <div className="house-turn">
          <button type="button" className="btn" {...turn(-1)}>{text.ui.back}</button>
          <span>{step + 1} / {last + 1}</span>
          <button type="button" className="btn btn-next" {...turn(1)}>{text.ui.next}</button>
        </div>
      </div>
    </>
  )
}
