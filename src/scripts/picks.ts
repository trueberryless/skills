import { DEFAULT_OPTIONS } from '../../lib/compose.ts'
import type { Options } from '../../lib/compose.ts'
import { readValue, writeValue } from './storage.ts'

const KEY = 'picks'

export function readPicks(): Picks | null {
  try {
    const value = JSON.parse(readValue(KEY) ?? 'null') as Partial<Picks> | null
    if (!Array.isArray(value?.ids)) return null
    return { ids: value.ids.map(String), options: { ...DEFAULT_OPTIONS, ...value.options } }
  } catch {
    return null
  }
}

export function writePicks(picks: Picks): void {
  writeValue(KEY, JSON.stringify(picks))
}

export interface Picks {
  ids: string[]
  options: Options
}
