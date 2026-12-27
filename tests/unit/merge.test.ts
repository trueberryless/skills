import { describe, expect, test } from 'vitest'

import { isSame, mergeRecord, planSync } from '../../skills/offline-sync/assets/merge.ts'
import type { OutboxEntry, Row, SyncedRecord, SyncInput } from '../../skills/offline-sync/assets/merge.ts'

interface Plant extends SyncedRecord {
  name: string
  note?: string
  tags?: string[]
}

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 12, minute)).toISOString()
const fern: Plant = { name: 'Fern', updatedAt: at(0) }

function plan(input: Partial<SyncInput<Plant>>) {
  const { operations, rows } = planSync<Plant>({
    isSameStorage: true,
    local: new Map(),
    outbox: new Map(),
    remote: new Map(),
    ...input,
  })
  return { operations, rows: Object.fromEntries(rows) }
}

describe('mergeRecord', () => {
  test('keeps edits of different fields in either order', () => {
    const mine = { ...fern, name: 'Ivy', updatedAt: at(1) }
    const theirs = { ...fern, note: 'Needs shade', updatedAt: at(2) }
    const expected = { name: 'Ivy', note: 'Needs shade', updatedAt: at(2) }
    expect(mergeRecord(fern, mine, theirs)).toEqual(expected)
    expect(mergeRecord(fern, theirs, mine)).toEqual(expected)
  })

  test('takes the newer edit of the same field in either order', () => {
    const mine = { ...fern, name: 'Ivy', updatedAt: at(1) }
    const theirs = { ...fern, name: 'Moss', updatedAt: at(2) }
    expect(mergeRecord(fern, mine, theirs).name).toBe('Moss')
    expect(mergeRecord(fern, theirs, mine).name).toBe('Moss')
  })

  test('removes a field that one side cleared', () => {
    const base = { ...fern, note: 'Dry' }
    expect(mergeRecord(base, { ...fern, updatedAt: at(1) }, base)).toEqual({ name: 'Fern', updatedAt: at(1) })
  })

  test('keeps fields it does not know', () => {
    const theirs = { ...fern, height: 3 }
    expect(mergeRecord<Plant>(fern, { ...fern, name: 'Ivy', updatedAt: at(1) }, theirs)).toHaveProperty('height', 3)
  })

  test('takes the newer record without a base', () => {
    const newer = { name: 'Ivy', updatedAt: at(1) }
    expect(mergeRecord(undefined, fern, newer)).toBe(newer)
    expect(mergeRecord(undefined, newer, fern)).toBe(newer)
  })

  test('has the same result in either order when the times are equal', () => {
    const [mine, theirs] = [
      { ...fern, name: 'Ivy' },
      { ...fern, name: 'Moss' },
    ]
    expect(mergeRecord(fern, mine, theirs)).toEqual(mergeRecord(fern, theirs, mine))
    expect(mergeRecord(undefined, mine, theirs)).toEqual(mergeRecord(undefined, theirs, mine))
  })
})

describe('planSync', () => {
  const synced = new Map<string, Row<Plant>>([['a', { base: fern, value: fern }]])
  const edited: Plant = { ...fern, name: 'Ivy', updatedAt: at(3) }

  test('creates a record that was never synced', () => {
    expect(plan({ local: new Map([['a', { value: fern }]]) }).operations).toEqual([
      { key: 'a', op: 'create', value: fern },
    ])
  })

  test('sends nothing when both sides agree', () => {
    expect(plan({ local: synced, remote: new Map([['a', { updatedAt: at(0), name: 'Fern' }]]) }).operations).toEqual([])
  })

  test('sends nothing for a create that arrived without being confirmed', () => {
    expect(plan({ local: new Map([['a', { value: fern }]]), remote: new Map([['a', fern]]) }).operations).toEqual([])
  })

  test('removes an unchanged record that was deleted elsewhere', () => {
    expect(plan({ local: synced })).toEqual({ operations: [], rows: {} })
  })

  test('keeps an edited record that was deleted elsewhere', () => {
    const local = new Map([['a', { base: fern, value: edited }]])
    expect(plan({ local }).operations).toEqual([{ key: 'a', op: 'create', value: edited }])
  })

  test('uploads everything to an empty storage it does not know', () => {
    const result = plan({ isSameStorage: false, local: synced })
    expect(result.operations).toEqual([{ key: 'a', op: 'create', value: fern }])
    expect(result.rows).toEqual({ a: { value: fern } })
  })

  describe('with a deletion in the outbox', () => {
    const outbox = new Map<string, OutboxEntry<Plant>>([
      ['a', { base: fern, op: 'delete', queuedAt: at(5), value: fern }],
    ])

    test('deletes a record nobody changed since', () => {
      expect(plan({ outbox, remote: new Map([['a', fern]]) })).toEqual({
        operations: [{ key: 'a', op: 'delete' }],
        rows: {},
      })
    })

    test('brings back a record that was edited elsewhere, whatever the clocks say', () => {
      const result = plan({ outbox, remote: new Map([['a', edited]]) })
      expect(result).toEqual({ operations: [], rows: { a: { base: edited, value: edited } } })
    })

    test('keeps the record of a storage it does not know', () => {
      expect(plan({ isSameStorage: false, outbox, remote: new Map([['a', fern]]) }).rows).toHaveProperty('a')
    })
  })
})

describe('isSame', () => {
  test('ignores the order of fields and respects the order of lists', () => {
    expect(isSame({ a: 1, b: { c: 1, d: 2 } }, { b: { d: 2, c: 1 }, a: 1 })).toBe(true)
    expect(isSame(['a', 'b'], ['b', 'a'])).toBe(false)
  })
})
