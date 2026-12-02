import { test } from 'node:test'
import assert from 'node:assert/strict'
import { skinFromSearch } from '../src/skins/skin.ts'

test('skin preview is opt-in and only accepts the two variants', () => {
  assert.equal(skinFromSearch(''), null)
  assert.equal(skinFromSearch('?skin=a'), 'a')
  assert.equal(skinFromSearch('?skin=b&x=1'), 'b')
  assert.equal(skinFromSearch('?skin=c'), null)
  assert.equal(skinFromSearch('?skin='), null)
})
