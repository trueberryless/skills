import { join } from 'node:path'

import { describe, expect, test } from 'vitest'

import { loadCollection } from '../../lib/collection.ts'
import { createIndex, createPrompt, createSkillMarkdown } from '../../lib/prompt.ts'

const collection = await loadCollection(join(import.meta.dirname, '../..'))
const prompt = createPrompt(collection, collection.groups[0]!, 'https://example.com')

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
})

describe('createSkillMarkdown', () => {
  test('drops the title and checkboxes and links the files of the skill', () => {
    const markdown = createSkillMarkdown(collection.skills.get('offline-sync')!)
    expect(markdown).not.toMatch(/^# /)
    expect(markdown).not.toContain('[ ]')
    expect(markdown).toContain('[`assets/merge.ts`](/skills/offline-sync/assets/merge.ts)')
  })
})

describe('createIndex', () => {
  test('starts with one title and links every skill', () => {
    const index = createIndex(collection, 'https://example.com')
    expect(index).toMatch(/^# .+\n\n> .+\n/)
    expect(index.match(/^# /gm)).toHaveLength(1)
    for (const name of collection.skills.keys()) expect(index).toContain(`(https://example.com/skills/${name}.md)`)
  })
})
