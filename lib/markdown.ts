import type { Collection, Skill } from './collection.ts'
import { composeMegaPrompt, composeTask, DEFAULT_OPTIONS, isRecommended } from './compose.ts'

const FILE_RE = /`((?:references|assets)\/[\w./-]+)`/g
const TASK_RE = /^- \[ \] /gm
const TITLE_RE = /^# .+\n+/

export function createSkillText({ body, name }: Skill, site: string): string {
  return body.replace(FILE_RE, `${site}/files/${name}/$1`).trim()
}

export function createSkillMarkdown({ body, name }: Skill): string {
  return body.replace(TITLE_RE, '').replace(TASK_RE, '- ').replace(FILE_RE, `[\`$1\`](/files/${name}/$1)`)
}

export function createRecommendedPrompt({ groups, tasks }: Collection, name: string, site: string): string {
  const group = groups.find((entry) => entry.name === name)!
  const picked = group.prompts.map((id) => tasks.get(id)!).filter((task) => isRecommended(task, DEFAULT_OPTIONS.isNew))
  return composeMegaPrompt({ intro: group.body.trim(), options: DEFAULT_OPTIONS, site, tasks: picked })
}

export function createIndex({ groups, skills, tasks }: Collection, site: string): string {
  const sections = groups.flatMap((group) => [
    `## ${group.title}`,
    `${group.description} The recommended tasks in one prompt: [${group.name}.md](${site}/${group.name}.md)`,
    ...group.tracks.map((track) => {
      const lines = group.prompts
        .map((id) => tasks.get(id)!)
        .filter((task) => task.track === track.id)
        .map(
          ({ ask, id, result, title }) =>
            `- [${title}](${site}/prompts/${id}.md): ${result}.${ask ? ' Ask first.' : ''}`,
        )
      return `### ${track.title}\n\n${lines.join('\n')}`
    }),
  ])
  const links = [...skills.values()].map(
    ({ name, summary, title }) => `- [${title}](${site}/skills/${name}.md): ${summary}`,
  )
  return `${[
    '# skills.felixs.dev',
    '> Prompts and skills that help coding agents build web apps with care.',
    'A prompt is one task to work through. A skill is the knowledge behind several of them. Every link is plain Markdown.',
    ...sections,
    '## Skills',
    'Install all of them with `npx skills add trueberryless/skills`.',
    links.join('\n'),
  ].join('\n\n')}\n`
}

export function createFullText(collection: Collection, site: string): string {
  const { skills, tasks } = collection
  const prompts = [...tasks.values()].map((task) => composeTask(task, site))
  const texts = [...skills.values()].map((skill) => `${createSkillText(skill, site)}\n`)
  return [createIndex(collection, site), ...prompts, ...texts].join('\n---\n\n')
}
