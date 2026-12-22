// What the Seer makes of his guesses: the three bars, his words and his pose. No DOM; the clock comes in as `now`, in ms.
import type { Guess } from './guess.ts'
import type { Word } from './net.ts'

/** Unsure from here on, sure above the second, and above the third he boasts. */
export const UNSURE = 0.35, SURE = 0.6, CERTAIN = 0.9
/** A change stays this long before he shows it, so nothing flickers. */
export const STAY = 250
/** The hand rests: he turns away if he still has no idea. */
export const REST = 1200

export type Pose = 'watch' | 'beard' | 'point' | 'away'
type Mood = 'none' | 'unsure' | 'sure' | 'certain'

export interface Mind {
  /** The words beside the bars, from the top. */
  shown: Word[]
  mood: Mood
  /** Who has been ahead at a bar without being shown yet, and since when; the same for his mood. */
  rivals: ({ word: Word; since: number } | null)[]
  next: { mood: Mood; since: number } | null
  /** The word he is sure of, and the line that made him sure. */
  sure: { word: Word; line: number } | null
  /** The word he boasts of; he does so once a drawing. */
  boast: { word: Word; over: boolean } | null
}
export const newMind = (): Mind => ({ shown: [], mood: 'none', rivals: [null, null, null], next: null, sure: null, boast: null })

/** He has guessed, or time has passed. `line` is the number of the stroke that is being drawn or was drawn last. */
export function follow(m: Mind, guesses: readonly Guess[], line: number, now: number): void {
  if (guesses.length === 0) { Object.assign(m, newMind()); return }
  const first = m.shown.length === 0
  for (let i = 0; i < 3; i++) {
    const above = m.shown.slice(0, i), best = guesses.find((g) => !above.includes(g.word))!.word
    if (best === m.shown[i]) { m.rivals[i] = null; continue }
    if (m.rivals[i]?.word !== best) m.rivals[i] = { word: best, since: now }
    if (first || above.includes(m.shown[i]) || now - m.rivals[i]!.since >= STAY) { m.shown[i] = best; m.rivals[i] = null }
  }

  const { word, share } = guesses[0]
  if (share <= SURE) m.sure = null
  else if (m.sure?.word !== word) m.sure = { word, line }

  const top = shareOf(guesses, m.shown[0])
  const mood: Mood = top < UNSURE ? 'none' : top <= SURE ? 'unsure' : top <= CERTAIN ? 'sure' : 'certain'
  if (mood === m.mood) m.next = null
  else {
    if (m.next?.mood !== mood) m.next = { mood, since: now }
    if (first || now - m.next!.since >= STAY) { m.mood = mood; m.next = null }
  }

  if (m.boast && (m.mood !== 'certain' || m.boast.word !== m.shown[0])) m.boast.over = true
  if (!m.boast && m.mood === 'certain' && m.sure?.word === m.shown[0]) m.boast = { word: m.shown[0], over: false }
}

/** Something is about to change without new ink: ask again. */
export const restless = (m: Mind) => m.next !== null || m.rivals.some(Boolean)

export const shareOf = (guesses: readonly Guess[], word: Word) => guesses.find((g) => g.word === word)?.share ?? 0
/** Never 100: he is a network, not an oracle. */
export const percent = (share: number) => Math.min(99, Math.round(share * 100))

const PLURAL: readonly Word[] = ['stairs', 'eyeglasses']
export const withArticle = (word: Word) => (PLURAL.includes(word) ? word : `${'aeiou'.includes(word[0]) ? 'an' : 'a'} ${word}`)
const sentence = (s: string) => `${s[0].toUpperCase()}${s.slice(1)}.`
const ORDER = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
export const ordinal = (n: number) => ORDER[n - 1] ?? `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

export function says(m: Mind, resting: boolean): string {
  const [a, b] = m.shown
  if (!a) return 'If it smears, the brush betrayed me.'
  if (m.mood === 'none') return resting ? 'I was not looking. Go on.' : 'Go on.'
  if (m.mood === 'unsure') return `${sentence(withArticle(a))} Or ${withArticle(b)}.`
  if (a === 'mouse') return 'That is no mouse. That is a portrait.'
  if (m.boast && !m.boast.over && m.sure) return `${sentence(withArticle(a))} I knew at the ${ordinal(m.sure.line)} line.`
  return sentence(withArticle(a))
}

export function pose(m: Mind, resting: boolean): Pose {
  if (m.shown.length === 0) return 'watch'
  return m.mood === 'none' ? (resting ? 'away' : 'watch') : m.mood === 'unsure' ? 'beard' : 'point'
}
