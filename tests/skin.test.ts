import { test } from 'node:test'
import assert from 'node:assert/strict'
import { skinFromSearch } from '../src/skins/skin.ts'

test('Ember is the default skin', () => {
  assert.equal(skinFromSearch(''), 'a')
  assert.equal(skinFromSearch('?skin=c'), 'a')
  assert.equal(skinFromSearch('?skin='), 'a')
  assert.equal(skinFromSearch('?other=1'), 'a')
})

test('the classic look and Arcane stay reachable by query', () => {
  assert.equal(skinFromSearch('?skin=classic'), null)
  assert.equal(skinFromSearch('?skin=b&x=1'), 'b')
  assert.equal(skinFromSearch('?skin=a'), 'a')
})
