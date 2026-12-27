import { loadCollection } from '../lib/collection.ts'

export const ROOT = process.cwd()
export const SITE = 'https://skills.felixs.dev'
export const REPOSITORY = 'https://github.com/trueberryless/skills'

export const collection = await loadCollection(ROOT)
export const group = collection.groups[0]!
export const skills = group.skills.map((name) => collection.skills.get(name)!)

export function createTextResponse(text: string, type = 'text/markdown'): Response {
  return new Response(text, { headers: { 'content-type': `${type}; charset=utf-8` } })
}
