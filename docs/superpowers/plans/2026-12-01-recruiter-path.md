# Recruiter Path Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A recruiter reaches contact details, a CV PDF and the headline outcomes in one click from any state, and can share a link to a single project or case study, without changing the pixel room or any locked asset.

**Architecture:** Phase 0 adds two top-bar controls (Contact popover, CV download), an outcome line per project that replaces the role hint on project choices, and a phone rule that lets the dialogue box shrink to its current text while a panel is open. Phase 1 adds a `quick` location rendered as a full-height sheet, a hash router that maps locations to `#quick`, `#cv`, `#work`, `#archive`, `#gallery`, `#project/<id>` and `#case/<id>` both ways, and a build step that renders the same sheet to static HTML inside `#root` for crawlers and ATS tools.

**Tech Stack:** React 19, TypeScript 5.9, Vite 7, plain CSS, `node --test` for unit tests, Playwright (Edge channel, `npm install --no-save playwright`) for the browser verify scripts.

Source of the decisions: the owner-approved review page `osprey/artifacts/portfolio-review.html` (2026-12-01) and the coordinator's brief. Owner decisions recorded there:

- A visible Contact control and CV download in the top bar are allowed: an explicit exception to the 2026-09-15 "no top-bar shortcuts" rule. Projects, the album and the drawer stay room-only.
- The public CV shows email only: no phone number.
- The Langrisser IV editor and other game side projects are **not** added.
- Phase 2 (UI direction A+B re-skin) is **on hold** (coordinator, 2026-12-01): the owner is previewing direction C. Nothing in Phases 0–1 commits the visual system either way.

Locked assets (`docs/DESIGN_CONTRACT.md`) are untouched: no file under `src/art/**` changes, and no hotspot box moves.

---

## File structure

| File | Responsibility |
| --- | --- |
| `public/cv/hoang-cong-tho-cv-public.pdf` (new, committed) | Public CV: rebuilt from the owner's LaTeX source without the `\phone` line; links to github.com/kinema0109 and the current LinkedIn and portfolio URLs |
| `.gitignore` | Keep ignoring private CVs, un-ignore the public file |
| `src/content/site.ts`, `src/content/types.ts` | `site.cv` (path + download name) |
| `src/components/ContactMenu.tsx` (new) | Top-bar Contact button + popover: email with Copy, GitHub, LinkedIn |
| `src/content/i18n/en.ts`, `types.ts` | `outcome` per project, top-bar labels, Quick view text |
| `src/content/story.ts`, `src/state/view.ts` | Project choices show the outcome instead of the role |
| `src/styles.css` | Top-bar controls, phone dialogue shrink, Quick view sheet |
| `src/state/navigation.ts` | `quick` location |
| `src/state/route.ts` (new) | `locationToHash` / `hashToLocation`, pure |
| `src/components/QuickView.tsx` (new) | The sheet; pure render of content, used by the app and the prerender |
| `src/prerender.tsx` (new), `scripts/prerender-quick.mjs` (new) | Build-time static Quick view inside `#root` |
| `tests/route.test.ts` (new) | Hash round trips, unknown hashes |
| `scripts/verify-recruiter-path.mjs` (new) | Browser checks for Phases 0 and 1 |

---

## Phase 0 — contact one click away (PR 1)

### Task 0.1: Public CV PDF
- [ ] Copy `F:/project/ai-job-search/cv/main_onetechstop_danang.tex` (byte-identical source of the current `public/cv/hoang-cong-tho-cv.pdf`) to the scratchpad, drop the `\phone[mobile]{…}` line, `lualatex` it.
- [ ] Check: `pdftotext` contains no `44495192`; link URIs are mailto, LinkedIn, `https://github.com/kinema0109`, `https://thohoang.vercel.app`; page 1 render compared with the original at 70 dpi (same layout, phone gone).
- [ ] Save as `public/cv/hoang-cong-tho-cv-public.pdf`; add `!public/cv/hoang-cong-tho-cv-public.pdf` to `.gitignore` after `public/cv/*.pdf`. A different name from the private file, so pulling never collides with the owner's local copy.

### Task 0.2: CV download + Contact in the top bar
- [ ] `site.cv = { file: '/cv/hoang-cong-tho-cv-public.pdf', downloadName: 'Hoang-Cong-Tho-CV.pdf' }`.
- [ ] `ContactMenu`: a `nav-btn` with `aria-expanded`/`aria-controls`, toggling a panel (`role="dialog"`, non-modal) under the top bar: email as a `mailto:` link plus a Copy button (`navigator.clipboard.writeText`, "Copied" for 2 s, falls back to selecting the text), GitHub, LinkedIn, the CV link again. Closes on Escape, outside click, or picking a link; focus returns to the button.
- [ ] App's Escape handler ignores the key while the contact panel is open (`[data-contact-open]` on `.app`) so the story does not step back.
- [ ] CV link: `<a class="nav-btn" href={site.cv.file} download={site.cv.downloadName}>`, label "CV ↓".
- [ ] Phone (≤699px): day/night and sound collapse to their icons so name + Contact + CV fit at 360px.
- [ ] Update README "Always available" row and the 2026-09-15 note in `docs/DESIGN_CONTRACT.md` with the 2026-12-01 exception.

### Task 0.3: Outcome metrics on project choices
- [ ] `ProjectText.outcome: string`; English values, all taken from facts already on the site:
  - CBPO: `5 clusters off Atlas · near-zero downtime`
  - CA2T: `Led a team of 5 · dynamic RBAC`
  - TheAvoTree: `~2,000 orders a day off WordPress`
  - SingleKey: `~20% sign-up lift per winning test`
  - Suzu.net: `−40% messaging latency · CWV Good`
  - Yokara & iKara: `2M+ users · 100% transaction integrity`
- [ ] Featured choices (`story.ts`) and archive choices (`view.ts`) use `outcome` as the hint (archive keeps the company: `HDWEBSOFT · …`).
- [ ] The three "How do you work?" choices keep their project-name hint plus a metric: `CBPO · 1.6 TB`, `TheAvoTree · ~2,000 orders/day`, `CA2T · team of 5`.

### Task 0.4: Phone dialogue box shrinks while a panel is open
- [ ] On portrait phones (`max-width: 699px` and `min-height: 501px`), `.hud.has-panel .lines` uses `height: auto; max-height: var(--text-cap)` instead of the stable tallest-step height, and the empty portrait slot collapses, so the panel gets the space. Desktop and landscape keep the fixed textbox.
- [ ] Verify: on 390×844 with the CV open, the dialogue box is shorter than with no panel, and its text is not clipped.

### Task 0.5: Verify + PR
- [ ] `npm run build`, `npm test`, `node scripts/verify-recruiter-path.mjs`, plus the existing `verify-interactions`, `verify-room`, `verify-hover` against the dev server.
- [ ] Screenshots 1440×900 and 390×844 (scratchpad only, captureIds `cap-p0-*`), inspected at 1:1.
- [ ] PR "Put contact and the CV one click away"; own until the Vercel checks are green.

## Phase 1 — Quick view and deep links (PR 2, stacked on PR 1)

### Task 1.1: Routes
- [ ] `Location` gains `{ kind: 'quick' }`; `view.ts` builds it with `panel: { kind: 'quick' }`, one dialogue line, a choice back to the story.
- [ ] `src/state/route.ts`: `locationToHash(loc)` → `#quick`, `#cv`, `#gallery`, `#archive`, `#work`, `#how`, `#outside`, `#project/<id>`, `#case/<caseId>` (any story node id, step dropped), `''` for intro. `hashToLocation(hash)` is the inverse; unknown → `null`.
- [ ] Tests in `tests/route.test.ts` for every kind, step dropping, unknown ids, URL-encoded input.
- [ ] App: on load, a valid hash starts at `[HOME, target]` so Back goes to the room's start; on location change `history.replaceState` writes the hash; `hashchange` dispatches `go`.

### Task 1.2: Quick view sheet
- [ ] `QuickView` renders: name, role · years, current employer and city, headline stack; three KPI tiles (`1.6 TB` largest DB moved off Atlas; `~0` downtime across 5 clusters; `6` MCP tools for AI agents); featured projects with outcome and a link to `#project/<id>` and the case study; contact links; CV download. Every fact comes from `en.ts`, `projects.ts`, `site.ts` — no new claims.
- [ ] Top bar: a "Quick view" link (`href="#quick"`) before Contact and CV.
- [ ] In the app it is a panel that fills the HUD (`.hud.has-quick`), with the same Back/Home controls.

### Task 1.3: Prerender
- [ ] `src/prerender.tsx` exports `render()` = `renderToStaticMarkup(<QuickView content={CONTENT.en} static />)`.
- [ ] `scripts/prerender-quick.mjs`: Vite `ssrLoadModule` the entry, insert the markup into `dist/index.html` at `<div id="root">…</div>`; fail the build if the marker is missing.
- [ ] `index.html` inline script adds `js` to `<html>`; `.js .quick-static { display: none }` unless the hash is `#quick`, so the room opens without a flash; with JS off the sheet is the page.
- [ ] `build` script: `tsc --noEmit && vite build && node scripts/prerender-quick.mjs`.
- [ ] `sitemap.xml` unchanged (hash URLs are one page).

### Task 1.4: Verify + PR
- [ ] `curl`/read `dist/index.html`: contains "Moving MongoDB off Atlas"-level facts (1.6 TB, CBPO, email link, CV link).
- [ ] Browser: `/#project/cbpo` opens CBPO, `/#case/cbpo-migration` opens the case study, Back returns to the intro, navigating updates the hash, `#quick` opens the sheet with JS and without JS.
- [ ] Screenshots desktop + phone of Quick view and a deep link (`cap-p1-*`).
- [ ] PR "Add a Quick view and a link per project and case study", base = Phase 0 branch; own until green.

## Phase 2 — on hold

UI direction A+B (unified pixel frames, bundled VT323 + JetBrains Mono, which both carry the Vietnamese subset, then a tactics-RPG status-window and stage-list skin) waits for the owner's choice between A+B and C. Fonts were checked: Pixelify Sans and Silkscreen have no Vietnamese subset (`ọ` in "Thọ" is missing), VT323 and Handjet do.
