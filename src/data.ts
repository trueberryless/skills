import { loadCollection } from '../lib/collection.ts'
import type { Task } from '../lib/compose.ts'

export const ROOT = process.cwd()
export const SITE = 'https://skills.felixs.dev'
export const REPOSITORY = 'https://github.com/trueberryless/skills'

export const collection = await loadCollection(ROOT)
export const group = collection.groups[0]!
export const skills = group.skills.map((name) => collection.skills.get(name)!)
export const tasks = group.prompts.map((id) => collection.tasks.get(id)!)

export function createTextResponse(text: string, type = 'text/markdown'): Response {
  return new Response(text, { headers: { 'content-type': `${type}; charset=utf-8` } })
}

export function getTrack(task: Task) {
  return group.tracks.find(({ id }) => id === task.track)!
}

export function getSkillTrack(name: string) {
  return getTrack(tasks.find(({ skill }) => skill === name)!)
}

export function getTopicPath(track: string): string {
  return `/?topic=${track}#prompts`
}
