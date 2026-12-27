import type { Collection, Group, Skill } from './collection.ts'

const FILE_RE = /`((?:references|assets)\/[\w./-]+)`/g
const FENCE_RE = /^(?:```|~~~)/
const HEADING_RE = /^#{1,5} /
const TASK_RE = /^- \[ \] /gm
const TITLE_RE = /^# .+\n+/

export function createPrompt({ skills }: Collection, group: Group, site: string): string {
  const parts = group.skills.map((name) => shiftHeadings(createSkillText(skills.get(name)!, site)))
  return `${[group.body.trim(), ...parts].join('\n\n')}\n`
}

export function createSkillText({ body, name }: Skill, site: string): string {
  return body.replace(FILE_RE, `${site}/skills/${name}/$1`).trim()
}

export function createSkillMarkdown({ body, name }: Skill): string {
  return body.replace(TITLE_RE, '').replace(TASK_RE, '- ').replace(FILE_RE, `[\`$1\`](/skills/${name}/$1)`)
}

export function createIndex({ groups, skills }: Collection, site: string): string {
  const sections = groups.map((group) => {
    const links = group.skills.map((name) => {
      const { summary, title } = skills.get(name)!
      return `- [${title}](${site}/skills/${name}.md): ${summary}`
    })
    return [
      `## ${group.title}`,
      group.description,
      `- [Everything in one prompt](${site}/${group.name}.md)\n${links.join('\n')}`,
    ]
  })
  return `${[
    '# skills.felixs.dev',
    '> Prompts and skills that help coding agents build web apps with care.',
    `Each link is plain Markdown. Start with the prompt of a group, or read one skill. The same skills can be installed with \`npx skills add trueberryless/skills\`.`,
    ...sections.flat(),
  ].join('\n\n')}\n`
}

function shiftHeadings(markdown: string): string {
  let isCode = false
  return markdown
    .split('\n')
    .map((line) => {
      if (FENCE_RE.test(line)) isCode = !isCode
      return !isCode && HEADING_RE.test(line) ? `#${line}` : line
    })
    .join('\n')
}
