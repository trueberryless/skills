import { join } from 'node:path'

import { describe, expect, test } from 'vitest'

import { loadCollection } from '../../lib/collection.ts'
import { createPrompt } from '../../lib/prompt.ts'

const collection = await loadCollection(join(import.meta.dirname, '../..'))
const prompt = createPrompt(collection, 'atproto', 'https://example.com')

describe('createPrompt', () => {
  test('starts with the instructions and contains every skill of the group', () => {
    expect(prompt).toMatch(/^You are helping someone build/)
    for (const heading of ['Start an ATproto app', 'Model data on ATproto', 'Release a web app']) {
      expect(prompt).toContain(`\n## ${heading}\n`)
    }
  })

  test('links to files that only exist next to a skill', () => {
    expect(prompt).toContain('https://example.com/skills/offline-sync/assets/merge.ts')
    expect(prompt).not.toMatch(/`references\//)
  })

  test('leaves code untouched', () => {
    expect(prompt).toContain('\n// shared/atproto/lexicons.ts\n')
  })

  test('refuses an unknown group', () => {
    expect(() => createPrompt(collection, 'gone', '')).toThrow("doesn't exist")
  })
})
