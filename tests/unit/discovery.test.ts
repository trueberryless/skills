import { createHash } from 'node:crypto'
import { join } from 'node:path'

import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, test } from 'vitest'

import { loadCollection } from '../../lib/collection.ts'
import { createArchive, createDiscoveryIndex } from '../../lib/discovery.ts'

const ROOT = join(import.meta.dirname, '../..')
const collection = await loadCollection(ROOT)

describe('createDiscoveryIndex', () => {
  test('lists every skill with the digest of its archive', async () => {
    const { skills } = await createDiscoveryIndex(ROOT, collection)
    expect(skills.map(({ name }) => name)).toEqual([...collection.skills.keys()])
    for (const { digest, name } of skills) {
      const archive = await createArchive(ROOT, collection.skills.get(name)!)
      expect(digest).toBe(`sha256:${createHash('sha256').update(archive).digest('hex')}`)
    }
  })
})

describe('createArchive', () => {
  test('holds SKILL.md at the root next to its files', async () => {
    const files = unzipSync(await createArchive(ROOT, collection.skills.get('offline-sync')!))
    expect(Object.keys(files)).toEqual(['SKILL.md', 'assets/merge.ts', 'assets/tid.ts'])
    expect(strFromU8(files['SKILL.md']!)).toContain('name: offline-sync')
  })
})
