import { join } from 'node:path'

import { describe, expect, test } from 'vitest'

import { createMarketplace, getProblems, loadCollection } from '../../lib/collection.ts'
import type { Collection, Skill } from '../../lib/collection.ts'

const skill: Skill = {
  body: 'Text',
  description: 'Does it.',
  files: [],
  folder: 'demo',
  name: 'demo',
  summary: 'It does it.',
  title: 'Demo',
}

function createCollection(changes: Partial<Skill> = {}, skills = ['demo']): Collection {
  const group = { body: '', description: 'A group.', name: 'group', prompts: [], skills, title: 'Group', tracks: [] }
  return { groups: [group], skills: new Map([['demo', { ...skill, ...changes }]]), tasks: new Map() }
}

describe('getProblems', () => {
  test('finds nothing in the published collection', async () => {
    expect(getProblems(await loadCollection(join(import.meta.dirname, '../..')))).toEqual([])
  })

  test('reports names that agents would refuse', () => {
    expect(getProblems(createCollection({ folder: 'Demo--x', name: 'Demo--x' }))).toContain(
      'skills/Demo--x: the name is not valid.',
    )
    expect(getProblems(createCollection({ folder: 'other' }))[0]).toContain('has to match the folder')
  })

  test('reports files that are missing or never mentioned', () => {
    expect(getProblems(createCollection({ body: 'See `references/a.md`.' }))[0]).toContain("doesn't exist")
    expect(getProblems(createCollection({ files: ['references/b.md'] }))[0]).toContain('never mentions')
  })

  test('reports a group with an unknown skill', () => {
    expect(getProblems(createCollection({}, ['demo', 'gone']))).toEqual([
      "groups/group.md: the skill `gone` doesn't exist.",
    ])
  })
})

describe('createMarketplace', () => {
  test('lists the skills of each group as a plugin', () => {
    expect(createMarketplace(createCollection()).plugins).toMatchObject([
      { name: 'group', skills: ['./skills/demo'], source: './' },
    ])
  })
})
