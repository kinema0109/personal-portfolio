import { useEffect, useRef } from 'react'
import type { Content } from '../content'
import { cvSummary } from '../content/cv'
import { formatPeriod } from '../content/projects'
import { site } from '../content/site'
import { useLocale } from '../i18n/LocaleProvider'
import { targetToHash } from '../state/route'
import { ContactIcon } from './ContactIcon'

/**
 * The whole profile on one sheet: role, three headline results, the projects with their outcomes,
 * experience and contact. Pure: it takes the content as a prop and uses no hooks, so the build can
 * render the same markup into index.html for crawlers and ATS tools (src/prerender.tsx).
 * Every fact here is already in the story, the project panels or the CV.
 */
export function QuickSheet({ content, page = false }: { content: Content; page?: boolean }) {
  const { text } = content
  const q = text.quick
  const Title = page ? 'h1' : 'h2'
  const email = site.contact.find((c) => c.id === 'email')?.value ?? null

  return (
    <article className="paper quick-sheet" aria-labelledby="quick-name">
      <header className="quick-head">
        <div className="quick-who">
          <p className="eyebrow">{q.eyebrow}</p>
          <Title id="quick-name" className="quick-name">
            {site.name}
          </Title>
          <p className="quick-headline">{q.headline}</p>
          <p className="meta">{q.summary}</p>
        </div>
        <div className="quick-actions">
          <a className="btn quick-cv" href={site.cv.file} download={site.cv.downloadName}>
            {text.ui.topbar.cvLabel} <span aria-hidden="true">↓</span>
          </a>
          {email && (
            <a className="contact-link" href={`mailto:${email}`}>
              <ContactIcon id="email" />
              <span>{email}</span>
            </a>
          )}
        </div>
      </header>

      <ul className="quick-kpis">
        {q.kpis.map((k) => (
          <li key={k.label}>
            <b>{k.value}</b>
            <span>{k.label}</span>
          </li>
        ))}
      </ul>

      <section className="quick-section" aria-labelledby="quick-featured">
        <h3 id="quick-featured" className="quick-label">
          {q.featured}
        </h3>
        <ul className="quick-projects">
          {content.featuredProjects.map((p) => (
            <li key={p.id}>
              <p className="quick-project-head">
                <strong>{p.name}</strong> <span className="meta">{p.company} · {p.period} · {p.role}</span>
              </p>
              <p className="quick-outcome">{p.outcome}</p>
              <p className="quick-links">
                <a href={targetToHash({ kind: 'project', id: p.id })} aria-label={`${q.details}: ${p.name}`}>
                  {q.details}
                </a>
                {p.relatedNode && (
                  <>
                    {' · '}
                    <a href={targetToHash({ kind: 'node', id: p.relatedNode })} aria-label={`${q.caseStudy}: ${p.name}`}>
                      {q.caseStudy}
                    </a>
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="quick-section" aria-labelledby="quick-others">
        <h3 id="quick-others" className="quick-label">
          {q.others}
        </h3>
        <ul className="quick-others">
          {content.archivedProjects.map((p) => (
            <li key={p.id}>
              <a href={targetToHash({ kind: 'project', id: p.id })}>{p.name}</a>{' '}
              <span className="meta">
                {p.company} · {p.outcome}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="quick-columns">
        <section className="quick-section" aria-labelledby="quick-experience">
          <h3 id="quick-experience" className="quick-label">
            {q.experience}
          </h3>
          <ul className="quick-jobs">
            {cvSummary.experience.map((job) => (
              <li key={job.company}>
                <strong>{job.company}</strong>{' '}
                <span className="meta">{formatPeriod(job.start, job.end, text.present)}</span>
              </li>
            ))}
            <li>
              <strong>{text.cv.school}</strong>{' '}
              <span className="meta">
                {formatPeriod(cvSummary.education.start, cvSummary.education.end, text.present)}
              </span>
            </li>
          </ul>
        </section>

        <section className="quick-section" aria-labelledby="quick-contact">
          <h3 id="quick-contact" className="quick-label">
            {q.contact}
          </h3>
          <ul className="contact-links">
            {site.contact.map((item) =>
              item.value === null ? null : (
                <li key={item.id}>
                  <a
                    className="contact-link"
                    href={item.kind === 'email' ? `mailto:${item.value}` : item.value}
                    target={item.kind === 'url' ? '_blank' : undefined}
                    rel="noopener"
                    aria-label={`${text.ui.cv.contactLabels[item.id]}: ${decodeURI(item.value)}`}
                  >
                    <ContactIcon id={item.id} />
                    <span>{text.ui.cv.contactLabels[item.id]}</span>
                  </a>
                </li>
              ),
            )}
          </ul>
        </section>
      </div>
    </article>
  )
}

/** The sheet inside the app: a full-screen dialog over the room, like the album. */
export function QuickView({ onClose }: { onClose: () => void }) {
  const { content } = useLocale()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="quick-viewer"
      aria-label={content.text.quick.title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="quick-bar">
        <button type="button" className="btn quick-close" onClick={onClose} autoFocus>
          <span aria-hidden="true">←</span> {content.text.quick.close} <kbd>Esc</kbd>
        </button>
      </div>
      <QuickSheet content={content} />
    </dialog>
  )
}
