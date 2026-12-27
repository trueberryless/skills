import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'

import { loadCollection } from '../lib/collection.ts'
import { createSkillMarkdown } from '../lib/markdown.ts'

const pages = defineCollection({
  loader: {
    name: 'skills',
    async load({ renderMarkdown, store }) {
      const { skills } = await loadCollection(process.cwd())
      store.clear()
      for (const skill of skills.values()) {
        const rendered = await renderMarkdown(createSkillMarkdown(skill))
        store.set({ data: {}, id: `skills/${skill.name}`, rendered })
      }
    },
  },
  schema: z.object({}),
})

export const collections = { pages }
