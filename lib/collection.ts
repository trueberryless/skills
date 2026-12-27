import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { parse } from 'yaml'

import type { Task, Track } from './compose.ts'

const FRONTMATTER_RE = /^---\n([\s\S]+?)\n---\n+([\s\S]*)$/
const LINK_RE = /`((?:references|assets)\/[\w./{},-]+)`/g
const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_DESCRIPTION_LENGTH = 1024
const MAX_LINES = 500
const MAX_NAME_LENGTH = 64

export async function loadCollection(root: string): Promise<Collection> {
  const names = await readdir(join(root, 'skills'))
  const skills = await Promise.all(names.filter((name) => !name.startsWith('.')).map((name) => loadSkill(root, name)))
  const files = (await readdir(join(root, 'groups'))).filter((file) => file.endsWith('.md'))
  const groups = await Promise.all(files.map((file) => loadGroup(root, file)))
  const tasks = await Promise.all(
    groups.flatMap(({ name, prompts }) => prompts.map((id) => loadTask(join(root, 'groups', name), id))),
  )
  return {
    groups,
    skills: new Map(skills.map((skill) => [skill.name, skill])),
    tasks: new Map(tasks.map((task) => [task.id, task])),
  }
}

export function getProblems({ groups, skills, tasks }: Collection): string[] {
  const problems: string[] = []
  for (const skill of skills.values()) {
    const report = (problem: string) => problems.push(`skills/${skill.folder}: ${problem}`)
    if (skill.name !== skill.folder) report(`the name \`${skill.name}\` has to match the folder.`)
    if (!NAME_RE.test(skill.name) || skill.name.length > MAX_NAME_LENGTH) report('the name is not valid.')
    if (!skill.description || skill.description.length > MAX_DESCRIPTION_LENGTH)
      report(`the description needs 1 to ${MAX_DESCRIPTION_LENGTH} characters.`)
    if (skill.body.split('\n').length > MAX_LINES) report(`SKILL.md is longer than ${MAX_LINES} lines.`)
    for (const link of getLinkedFiles(skill.body)) {
      if (!skill.files.includes(link)) report(`links to \`${link}\`, which doesn't exist.`)
    }
    const linked = new Set(getLinkedFiles(skill.body))
    for (const file of skill.files) if (!linked.has(file)) report(`never mentions \`${file}\`.`)
    if (!groups.some((group) => group.skills.includes(skill.name))) report('is in no group.')
  }
  for (const group of groups) {
    for (const id of group.prompts) {
      const { skill, sources, track } = tasks.get(id)!
      if (sources.some((source) => Object.keys(source).join() !== 'label,url'))
        problems.push(
          `groups/${group.name}/${id}.md: every source needs exactly a \`label\` and a \`url\`. Quote them.`,
        )
      if (!group.skills.includes(skill))
        problems.push(`groups/${group.name}/${id}.md: the skill \`${skill}\` is not in the group.`)
      if (!group.tracks.some((entry) => entry.id === track))
        problems.push(`groups/${group.name}/${id}.md: the track \`${track}\` doesn't exist.`)
    }
    for (const name of group.skills) {
      if (!skills.has(name)) problems.push(`groups/${group.name}.md: the skill \`${name}\` doesn't exist.`)
    }
  }
  return problems
}

export function createMarketplace({ groups }: Collection): Marketplace {
  return {
    name: 'trueberryless',
    owner: { name: 'trueberryless', url: 'https://felixs.dev' },
    description: 'Skills for building web apps with care.',
    plugins: groups.map(({ description, name, skills }) => ({
      name,
      description,
      source: './',
      strict: false,
      skills: skills.map((skill) => `./skills/${skill}`),
      homepage: `https://skills.felixs.dev/${name}`,
      license: 'MIT',
    })),
  }
}

function getLinkedFiles(body: string): string[] {
  return [...body.matchAll(LINK_RE)].map(([, path]) => path!)
}

async function loadGroup(root: string, file: string): Promise<Group> {
  const { body, data } = await loadMarkdown<Omit<Group, 'body'>>(join(root, 'groups', file))
  return { ...data, body }
}

async function loadTask(folder: string, id: string): Promise<Task> {
  const { body, data } = await loadMarkdown<Omit<Task, 'body' | 'id'>>(join(folder, `${id}.md`))
  return { ...data, body: body.trim(), id }
}

async function loadSkill(root: string, folder: string): Promise<Skill> {
  const directory = join(root, 'skills', folder)
  const { body, data } = await loadMarkdown<SkillFrontmatter>(join(directory, 'SKILL.md'))
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })
  const files = entries
    .filter((entry) => entry.isFile() && entry.name !== 'SKILL.md')
    .map((entry) => join(entry.parentPath, entry.name).slice(directory.length + 1))
  const { description, metadata, name } = data
  return { body, description, files: files.toSorted(), folder, name, summary: metadata.summary, title: metadata.title }
}

async function loadMarkdown<T>(path: string): Promise<{ body: string; data: T }> {
  const [, frontmatter, body] = FRONTMATTER_RE.exec(await readFile(path, 'utf8')) ?? []
  if (!frontmatter || body === undefined) throw new Error(`\`${path}\` needs frontmatter and a body.`)
  return { body, data: parse(frontmatter) as T }
}

export interface Collection {
  groups: Group[]
  skills: Map<string, Skill>
  tasks: Map<string, Task>
}

interface Group {
  body: string
  description: string
  name: string
  prompts: string[]
  skills: string[]
  title: string
  tracks: Track[]
}

export interface Skill {
  body: string
  description: string
  files: string[]
  folder: string
  name: string
  summary: string
  title: string
}

interface SkillFrontmatter {
  description: string
  metadata: { summary: string; title: string }
  name: string
}

interface Marketplace {
  description: string
  name: string
  owner: { name: string; url: string }
  plugins: {
    description: string
    homepage: string
    license: string
    name: string
    skills: string[]
    source: string
    strict: boolean
  }[]
}
