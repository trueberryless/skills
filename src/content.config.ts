import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'

import { loadCollection } from '../lib/collection.ts'
import { createSkillMarkdown } from '../lib/prompt.ts'

const pages = defineCollection({
  loader: {
    name: 'skills',
    async load({ renderMarkdown, store }) {
      const { groups, skills } = await loadCollection(process.cwd())
      store.clear()
      for (const skill of skills.values()) {
        const rendered = await renderMarkdown(createSkillMarkdown(skill))
        store.set({ data: {}, id: `skills/${skill.name}`, rendered })
      }
      for (const group of groups) {
        store.set({ data: {}, id: group.name, rendered: await renderMarkdown(group.body) })
      }
    },
  },
  schema: z.object({}),
})

export const collections = { pages }
