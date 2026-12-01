import { useEffect, useId, useRef, useState } from 'react'
import { site } from '../content/site'
import { useLocale } from '../i18n/LocaleProvider'
import { ContactIcon } from './ContactIcon'

/**
 * Top-bar Contact button and its small panel: email with a Copy button, GitHub, LinkedIn and the CV.
 * The owner allowed this one shortcut outside the room (2026-12-01), because the site's goal is a
 * message and the details were otherwise two clicks deep in the drawer.
 *
 * A disclosure, not a modal: it closes on Escape, on a click outside it, or once a link is picked.
 * Escape is caught before the app's own handler, so closing it never also steps the story back.
 */
export function ContactMenu() {
  const { text } = useLocale().content
  const labels = text.ui.topbar
  const contactLabels = text.ui.cv.contactLabels
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const email = site.contact.find((c) => c.id === 'email')?.value ?? null
  const links = site.contact.filter((c) => c.kind === 'url' && c.value !== null)

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    }
    function onPointer(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(t)
  }, [copied])

  async function copyEmail() {
    if (!email) return
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
    } catch {
      // No clipboard access (insecure context, denied permission): select the address so the
      // reader can copy it by hand.
      const node = panelRef.current?.querySelector('.contact-pop-address')
      if (node) window.getSelection()?.selectAllChildren(node)
    }
  }

  return (
    <div className="contact-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="nav-btn nav-contact"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">✉</span>
        <span className="nav-contact-text">{labels.contact}</span>
      </button>
      {open && (
        <div ref={panelRef} id={panelId} className="paper contact-pop" role="dialog" aria-label={labels.contactTitle}>
          <p className="contact-pop-title">{labels.contactTitle}</p>
          {email && (
            <div className="contact-pop-email">
              <a className="contact-link" href={`mailto:${email}`} onClick={() => setOpen(false)}>
                <ContactIcon id="email" />
                <span className="contact-pop-address">{email}</span>
              </a>
              <button type="button" className="btn contact-copy" onClick={copyEmail} aria-label={labels.copyLabel(email)}>
                {copied ? labels.copied : labels.copy}
              </button>
              <span className="visually-hidden" aria-live="polite">
                {copied ? labels.copied : ''}
              </span>
            </div>
          )}
          <ul className="contact-links">
            {links.map((item) => (
              <li key={item.id}>
                <a
                  className="contact-link"
                  href={item.value!}
                  target="_blank"
                  rel="noopener"
                  title={decodeURI(item.value!)}
                  onClick={() => setOpen(false)}
                >
                  <ContactIcon id={item.id} />
                  <span>{contactLabels[item.id]}</span>
                </a>
              </li>
            ))}
            <li>
              <a className="contact-link" href={site.cv.file} download={site.cv.downloadName} onClick={() => setOpen(false)}>
                <span className="contact-icon contact-icon-text" aria-hidden="true">↓</span>
                <span>{labels.cvLabel}</span>
              </a>
            </li>
          </ul>
        </div>
      )}
    </div>
  )
}
