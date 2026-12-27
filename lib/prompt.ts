import type { Collection } from './collection.ts'

const FILE_RE = /`((?:references|assets)\/[\w./{},-]+)`/g
const FENCE_RE = /^(?:```|~~~)/
const HEADING_RE = /^#{1,5} /

export function createPrompt({ groups, skills }: Collection, name: string, site: string): string {
  const group = groups.find((entry) => entry.name === name)
  if (!group) throw new Error(`The group \`${name}\` doesn't exist.`)

  const parts = group.skills.map((skill) => {
    const { body } = skills.get(skill)!
    return shiftHeadings(body.replace(FILE_RE, `${site}/skills/${skill}/$1`).trim())
  })
  return `${[group.body.trim(), ...parts].join('\n\n')}\n`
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
