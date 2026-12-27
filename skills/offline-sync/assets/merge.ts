export function mergeRecord<T extends SyncedRecord>(base: T | undefined, mine: T, theirs: T): T {
  const isMineNewer = isNewer(mine, theirs)
  if (!base) return isMineNewer ? mine : theirs

  const merged: Record<string, unknown> = {}
  for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)])) {
    const value = pickField(base, mine, theirs, key, isMineNewer)
    if (value !== undefined) merged[key] = value
  }
  merged.updatedAt = isMineNewer ? mine.updatedAt : theirs.updatedAt
  return merged as T
}

export function planSync<T extends SyncedRecord>({ isSameStorage, local, outbox, remote }: SyncInput<T>): SyncPlan<T> {
  const rows = new Map<string, Row<T>>()
  const operations: Operation<T>[] = []

  for (const [key, row] of local) {
    const base = isSameStorage ? row.base : undefined
    const theirs = remote.get(key)
    const isChanged = !base || !isSame(base, row.value)

    if (!theirs) {
      if (!isChanged) continue
      rows.set(key, { value: row.value })
      operations.push({ key, op: 'create', value: row.value })
      continue
    }

    const value = isChanged ? mergeRecord(base, row.value, theirs) : theirs
    rows.set(key, { base: theirs, value })
    if (!isSame(value, theirs)) operations.push({ key, op: 'put', value })
  }

  for (const [key, theirs] of remote) {
    if (local.has(key)) continue

    const entry = outbox.get(key)
    if (isSameStorage && entry?.op === 'delete' && isKnown(entry, theirs)) {
      operations.push({ key, op: 'delete' })
      continue
    }
    rows.set(key, { base: theirs, value: theirs })
  }

  return { operations, rows }
}

export function isSame(a: unknown, b: unknown): boolean {
  return serialize(a) === serialize(b)
}

function isKnown<T>({ base, value }: OutboxEntry<T>, theirs: T): boolean {
  return isSame(base, theirs) || isSame(value, theirs)
}

function pickField(base: object, mine: object, theirs: object, key: string, isMineNewer: boolean): unknown {
  const [before, here, there] = [base, mine, theirs].map((record) => (record as Record<string, unknown>)[key])
  const isChangedHere = !isSame(here, before)
  const isChangedThere = !isSame(there, before)
  return isChangedHere && (!isChangedThere || isMineNewer) ? here : there
}

function isNewer(a: SyncedRecord, b: SyncedRecord): boolean {
  const difference = getTime(a) - getTime(b)
  return difference === 0 ? serialize(a) > serialize(b) : difference > 0
}

function getTime(record: SyncedRecord): number {
  return Date.parse(record.updatedAt) || 0
}

function serialize(value: unknown): string {
  return JSON.stringify(value, (_key, nested: unknown) => {
    if (!nested || typeof nested !== 'object' || Array.isArray(nested)) return nested
    return Object.fromEntries(Object.entries(nested).toSorted(([a], [b]) => (a < b ? -1 : 1)))
  })
}

export interface SyncedRecord {
  updatedAt: string
}

export interface Row<T> {
  /** The value both sides had after the last sync. */
  base?: T
  value: T
}

export interface OutboxEntry<T> {
  /** For a deletion: `base` and `value` of the deleted row, to notice an edit made elsewhere since. */
  base?: T
  op: 'delete' | 'put'
  queuedAt: string
  value?: T
}

export interface SyncInput<T> {
  /** Whether the remote side is the storage of the last sync. If not, a missing record is not a deletion. */
  isSameStorage: boolean
  local: Map<string, Row<T>>
  outbox: Map<string, OutboxEntry<T>>
  remote: Map<string, T>
}

export interface Operation<T> {
  key: string
  op: 'create' | 'delete' | 'put'
  value?: T
}

export interface SyncPlan<T> {
  operations: Operation<T>[]
  rows: Map<string, Row<T>>
}
