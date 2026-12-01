import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hashToTarget, targetToHash } from '../src/state/route.ts'
import type { Target } from '../src/content/types.ts'

const ROUND_TRIPS: [Target, string][] = [
  [{ kind: 'quick' }, '#quick'],
  [{ kind: 'cv' }, '#cv'],
  [{ kind: 'gallery' }, '#gallery'],
  [{ kind: 'archive' }, '#archive'],
  [{ kind: 'project', id: 'cbpo' }, '#project/cbpo'],
  [{ kind: 'project', id: 'theavotree' }, '#project/theavotree'],
  [{ kind: 'node', id: 'work' }, '#work'],
  [{ kind: 'node', id: 'cbpo' }, '#cbpo'],
  [{ kind: 'node', id: 'cbpo-migration' }, '#cbpo-migration'],
  [{ kind: 'node', id: 'how-roles' }, '#how-roles'],
]

test('every place has a hash that leads back to it', () => {
  for (const [target, hash] of ROUND_TRIPS) {
    assert.equal(targetToHash(target), hash)
    assert.deepEqual(hashToTarget(hash), target, hash)
  }
})

test('the intro has no hash, and an empty hash is the intro', () => {
  assert.equal(targetToHash({ kind: 'node', id: 'intro' }), '')
  assert.equal(hashToTarget(''), null)
  assert.equal(hashToTarget('#'), null)
  assert.equal(hashToTarget('#intro'), null)
})

test('a project and the story node with the same id stay apart', () => {
  assert.deepEqual(hashToTarget('#cbpo'), { kind: 'node', id: 'cbpo' })
  assert.deepEqual(hashToTarget('#project/cbpo'), { kind: 'project', id: 'cbpo' })
})

test('hand-typed links are forgiving about case, slashes and encoding', () => {
  assert.deepEqual(hashToTarget('#Quick'), { kind: 'quick' })
  assert.deepEqual(hashToTarget('#/project/CBPO/'), { kind: 'project', id: 'cbpo' })
  assert.deepEqual(hashToTarget('#cbpo%2Dmigration'), { kind: 'node', id: 'cbpo-migration' })
  assert.deepEqual(hashToTarget('quick'), { kind: 'quick' })
})

test('unknown or malformed hashes open nothing', () => {
  for (const hash of ['#nope', '#project/', '#project/nope', '#project/cbpo/extra', '#%E0%A4%A', '#toString', '#project/constructor', '#dialogue']) {
    assert.equal(hashToTarget(hash), null, hash)
  }
})
