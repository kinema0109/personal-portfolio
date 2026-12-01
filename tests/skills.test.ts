import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PROJECTS } from '../src/content/projects.ts'
import { ALSO_USES, FROM_CV, SKILL_GROUPS, evidenceFor } from '../src/content/skills.ts'

const grouped = SKILL_GROUPS.flatMap((g) => g.items)
const used = new Set(PROJECTS.flatMap((p) => p.technologies))

test('every technology a project lists shows up in a skill group', () => {
  assert.deepEqual([...used].filter((t) => !grouped.includes(t)), [])
})

test('a skill group holds only what a project evidences (anything else would be hidden silently)', () => {
  assert.deepEqual(grouped.filter((t) => evidenceFor(t) === null), [])
})

test('the "from the CV" and "also uses" tiers hold nothing a project already evidences', () => {
  assert.deepEqual([...FROM_CV, ...ALSO_USES].filter((t) => used.has(t)), [])
})
