import { join } from 'node:path'

import { describe, expect, test } from 'vitest'

import { loadCollection } from '../../lib/collection.ts'
import { composeMegaPrompt, composeTask, DEFAULT_OPTIONS, isRecommended } from '../../lib/compose.ts'
import { createFullText, createIndex, createRecommendedPrompt, createSkillMarkdown } from '../../lib/markdown.ts'

const SITE = 'https://example.com'
const collection = await loadCollection(join(import.meta.dirname, '../..'))
const tasks = [...collection.tasks.values()]

function compose(ids: string[], options = {}) {
  const picked = ids.map((id) => collection.tasks.get(id)!)
  return composeMegaPrompt({ intro: 'Hello.', options: { ...DEFAULT_OPTIONS, ...options }, site: SITE, tasks: picked })
}

describe('composeMegaPrompt', () => {
  test('numbers the picked tasks and leaves out the others', () => {
    const prompt = compose(['save-first', 'merge-edits'])
    expect(prompt).toContain('## Task 1 of 2: Save on the device first')
    expect(prompt).toContain('## Task 2 of 2: Merge two devices, field by field')
    expect(prompt).not.toContain('Let people use the account they have')
  })

  test('only explains asking first when a picked task needs it', () => {
    expect(compose(['save-first'])).not.toContain('ask me first')
    const prompt = compose(['save-first', 'own-look'])
    expect(prompt).toContain('Some tasks say that you ask me first.')
    expect(prompt).toContain('**Ask me first.** It changes how everything looks')
  })

  test('follows every option', () => {
    const [off, on] = [
      compose(['save-first'], { commits: false, decides: false, isNew: false, packages: false, plans: false }),
      compose(['save-first'], { commits: true, decides: true, isNew: true, packages: true, plans: true }),
    ]
    const rules: [string, string][] = [
      ["Don't commit.", 'Commit after each task'],
      ['Ask me whenever there is more than one', 'Decide small things yourself'],
      ['This app exists already.', 'This is a new app.'],
      ['Ask me before you add a package', 'Add a package when it saves'],
      ['Start with the first task right away.', 'wait for my yes'],
    ]
    for (const [whenOff, whenOn] of rules) {
      expect(off).toContain(whenOff)
      expect(off).not.toContain(whenOn)
      expect(on).toContain(whenOn)
      expect(on).not.toContain(whenOff)
    }
  })

  test('never lets the agent go online by itself', () => {
    expect(compose([], { decides: true, plans: false })).toContain('Never push, deploy, publish')
    for (const task of tasks) expect(composeTask(task, SITE)).toContain("Don't push, deploy or publish")
  })
})

describe('isRecommended', () => {
  test('leaves out what needs a question first and what does not fit', () => {
    const ids = (isNew: boolean) => tasks.filter((task) => isRecommended(task, isNew)).map(({ id }) => id)
    expect(ids(true)).toContain('scaffold')
    expect(ids(true)).not.toContain('change-schema')
    expect(ids(false)).not.toContain('scaffold')
    expect(ids(false)).toContain('change-schema')
    for (const { ask, id } of tasks) if (ask) expect([...ids(true), ...ids(false)]).not.toContain(id)
  })
})

describe('the texts for agents', () => {
  test('link every prompt and skill once in the index', () => {
    const index = createIndex(collection, SITE)
    expect(index.match(/^# /gm)).toHaveLength(1)
    for (const { id } of tasks) expect(index.split(`(${SITE}/prompts/${id}.md)`)).toHaveLength(2)
    for (const name of collection.skills.keys()) expect(index.split(`(${SITE}/skills/${name}.md)`)).toHaveLength(2)
  })

  test('hold every prompt and skill in the full text', () => {
    const text = createFullText(collection, SITE)
    for (const { title } of tasks) expect(text).toContain(`\n# ${title}\n`)
    expect(text).toContain('# Save first, then sync without losing anything')
  })

  test('offer the recommended tasks in one prompt', () => {
    const prompt = createRecommendedPrompt(collection, 'atproto', SITE)
    expect(prompt).toMatch(/^You are helping me build a web app on ATproto/)
    expect(prompt).not.toContain('**Ask me first.**')
  })

  test('drop the title and checkboxes of a skill page and link its files', () => {
    const markdown = createSkillMarkdown(collection.skills.get('offline-sync')!)
    expect(markdown).not.toMatch(/^# /)
    expect(markdown).not.toContain('[ ]')
    expect(markdown).toContain('[`assets/merge.ts`](/files/offline-sync/assets/merge.ts)')
  })
})
