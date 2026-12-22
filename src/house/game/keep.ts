/** Opens the game with what she remembers in this browser, and writes it down. Without storage it works the same and forgets. */
import { newGame, type Game } from './game.ts'
import { pack, seeded, unpack } from './learn.ts'

const KEY = 'tho-house:sparkle'
const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }

/** `?seed=N` fixes every draw, for tests. */
export function openGame(now: number): Game {
  const seed = new URLSearchParams(window.location.search).get('seed')
  return { ...newGame(unpack(read()), seed === null ? Math.random : seeded(Number(seed))), now }
}
export function write({ notes }: Game) { try { localStorage.setItem(KEY, pack(notes)) } catch { /* she forgets */ } }
