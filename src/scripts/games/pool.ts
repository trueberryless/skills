import { feed } from './feed.ts'
import type { Game, Size } from './game.ts'
import { hop } from './hop.ts'
import { kite } from './kite.ts'
import { needle } from './needle.ts'
import { pop } from './pop.ts'
import { rise } from './rise.ts'

export const GAMES: Game[] = [feed, hop, kite, needle, pop, rise]

export function pickGame(size: Size, last: string | null, random = Math.random): Game | undefined {
  const playable = GAMES.filter((game) => game.fits(size))
  const fresh = playable.filter(({ id }) => id !== last)
  const pool = fresh.length > 0 ? fresh : playable
  return pool[Math.floor(random() * pool.length)]
}
