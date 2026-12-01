import type { NodeId, ProjectId, Target } from '../content/types'

/**
 * Shareable links: one hash per place a visitor can be, so a recruiter can send a single project or
 * case study to a lead. The site stays one page; the hash only says where in it to open.
 *
 *   #quick            the Quick view sheet
 *   #cv  #gallery  #archive
 *   #project/<id>     a project's details (projects share ids with story nodes, hence the prefix)
 *   #<node>           a story node, e.g. #work, #how, #cbpo-migration (always from its first step)
 *
 * The intro has no hash. Anything unknown maps to null, and the visitor starts at the intro.
 */

/** Every story node, as a record so a node added to NodeId without a route fails the typecheck. */
const NODES: Record<NodeId, true> = {
  intro: true,
  work: true,
  how: true,
  'how-roles': true,
  cbpo: true,
  'cbpo-migration': true,
  'cbpo-mcp': true,
  'cbpo-cicd': true,
  'cbpo-shipping': true,
  avotree: true,
  singlekey: true,
  yokara: true,
  suzu: true,
  outside: true,
}

const PROJECTS: Record<ProjectId, true> = {
  cbpo: true,
  ca2t: true,
  theavotree: true,
  singlekey: true,
  suzu: true,
  yokara: true,
}

/** Places with a fixed hash and nothing else to say. */
const PLAIN = ['quick', 'cv', 'gallery', 'archive'] as const

/** A location (or any target) as its hash, '' for the intro. Story steps are not part of the link. */
export function targetToHash(target: Target): string {
  switch (target.kind) {
    case 'node':
      return target.id === 'intro' ? '' : `#${target.id}`
    case 'project':
      return `#project/${target.id}`
    default:
      return `#${target.kind}`
  }
}

/** The target a hash names, or null for the intro, an empty hash or anything unknown. */
export function hashToTarget(hash: string): Target | null {
  let raw = hash.startsWith('#') ? hash.slice(1) : hash
  try {
    raw = decodeURIComponent(raw)
  } catch {
    return null
  }
  raw = raw.trim().replace(/^\/+|\/+$/g, '').toLowerCase()
  if (!raw) return null

  if ((PLAIN as readonly string[]).includes(raw)) return { kind: raw as (typeof PLAIN)[number] }

  const project = /^project\/(.+)$/.exec(raw)?.[1]
  if (project !== undefined) return Object.hasOwn(PROJECTS, project) ? { kind: 'project', id: project as ProjectId } : null

  if (Object.hasOwn(NODES, raw) && raw !== 'intro') return { kind: 'node', id: raw as NodeId }
  return null
}
