import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Guess } from '../src/house/seer/guess.ts'
import { follow, newMind, ordinal, percent, pose, restless, says, withArticle } from '../src/house/seer/mind.ts'
import { WORDS, type Word } from '../src/house/seer/net.ts'

const said = (...top: [Word, number][]): Guess[] => {
  const rest = WORDS.filter((w) => !top.some(([t]) => t === w)), left = (1 - top.reduce((a, [, s]) => a + s, 0)) / rest.length
  return [...top.map(([word, share]) => ({ word, share })), ...rest.map((word) => ({ word, share: left }))].sort((a, b) => b.share - a.share)
}

test('his words at every level of sureness', () => {
  const m = newMind()
  assert.equal(says(m, false), 'If it smears, the brush betrayed me.')
  assert.equal(pose(m, true), 'watch')
  follow(m, said(['cat', 0.3], ['mouse', 0.2]), 1, 0)
  assert.equal(says(m, false), 'Go on.')
  assert.deepEqual([pose(m, false), pose(m, true)], ['watch', 'away'])
  assert.equal(says(m, true), 'I was not looking. Go on.')
  follow(m, said(['cat', 0.5], ['mouse', 0.3]), 1, 100)
  assert.equal(says(m, false), 'Go on.')
  follow(m, said(['cat', 0.5], ['mouse', 0.3]), 1, 350)
  assert.equal(says(m, false), 'A cat. Or a mouse.')
  assert.equal(pose(m, true), 'beard')
  follow(m, said(['cat', 0.7], ['mouse', 0.2]), 2, 400)
  follow(m, said(['cat', 0.7], ['mouse', 0.2]), 2, 650)
  assert.equal(says(m, false), 'A cat.')
  assert.equal(pose(m, true), 'point')
})

test('he boasts once a drawing, with the line that made him sure', () => {
  const m = newMind(), sure = said(['cat', 0.95]), less = said(['cat', 0.7])
  follow(m, said(['cat', 0.65]), 2, 0)
  for (const t of [100, 400]) follow(m, sure, 4, t)
  assert.equal(says(m, false), 'A cat. I knew at the second line.')
  for (const t of [500, 800]) follow(m, less, 5, t)
  assert.equal(says(m, false), 'A cat.')
  for (const t of [900, 1200]) follow(m, sure, 6, t)
  assert.equal(says(m, false), 'A cat.')
  follow(m, [], 0, 1300)
  for (const t of [1400, 1700]) follow(m, sure, 1, t)
  assert.equal(says(m, false), 'A cat. I knew at the first line.')
})

test('a mouse is a portrait', () => {
  const m = newMind()
  follow(m, said(['mouse', 0.97]), 1, 0)
  assert.equal(says(m, false), 'That is no mouse. That is a portrait.')
})

test('a new leader stays 250 ms before the bars change places', () => {
  const m = newMind(), cat = said(['cat', 0.5], ['mouse', 0.4]), mouse = said(['mouse', 0.5], ['cat', 0.4])
  follow(m, cat, 1, 0)
  follow(m, mouse, 1, 100)
  assert.deepEqual(m.shown.slice(0, 2), ['cat', 'mouse'])
  assert.ok(restless(m))
  follow(m, cat, 1, 200)
  follow(m, mouse, 1, 300)
  follow(m, mouse, 1, 500)
  assert.equal(m.shown[0], 'cat')
  follow(m, mouse, 1, 550)
  assert.deepEqual(m.shown.slice(0, 2), ['mouse', 'cat'])
  assert.equal(new Set(m.shown).size, 3)
})

test('three different words are shown whatever he thinks', () => {
  const m = newMind()
  let seed = 1
  for (let i = 0; i < 3000; i++) {
    const g = WORDS.map((word) => ({ word, share: (seed = (seed * 48271) % 2147483647) / 2147483647 })), sum = g.reduce((a, b) => a + b.share, 0)
    follow(m, g.map((x) => ({ ...x, share: x.share / sum })).sort((a, b) => b.share - a.share), 1, i * 90)
    assert.equal(new Set(m.shown).size, 3)
    assert.ok(says(m, false).length > 0)
  }
})

test('articles, numbers of lines, per cent', () => {
  assert.deepEqual((['cat', 'umbrella', 'envelope', 'stairs', 'eyeglasses', 'light bulb'] as const).map(withArticle), ['a cat', 'an umbrella', 'an envelope', 'stairs', 'eyeglasses', 'a light bulb'])
  assert.deepEqual([1, 2, 12, 13, 21, 22, 111, 113].map(ordinal), ['first', 'second', 'twelfth', '13th', '21st', '22nd', '111th', '113th'])
  assert.deepEqual([0.9999, 0.714, 0.001].map(percent), [99, 71, 0])
})
