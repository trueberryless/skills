import type { APIRoute } from 'astro'

import { createPrompt } from '../../lib/prompt.ts'
import { collection, createTextResponse, SITE } from '../data.ts'

export const GET: APIRoute = () => {
  const prompts = collection.groups.map((group) => `# ${group.title}\n\n${createPrompt(collection, group, SITE)}`)
  return createTextResponse(prompts.join('\n'), 'text/plain')
}
