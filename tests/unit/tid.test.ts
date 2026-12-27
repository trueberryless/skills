import { describe, expect, test } from 'vitest'

import { createTid } from '../../skills/offline-sync/assets/tid.ts'

const TID_RE = /^[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$/

describe('createTid', () => {
  test('creates valid keys that sort by time, even within a millisecond or with a clock set back', () => {
    const now = Date.now()
    const tids = [now, now, now, now - 60_000, now + 1].map((time) => createTid(time))
    for (const tid of tids) expect(tid).toMatch(TID_RE)
    expect(tids.toSorted()).toEqual(tids)
    expect(new Set(tids).size).toBe(tids.length)
  })
})
