import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { zipSync } from 'fflate'

import type { Collection, Skill } from './collection.ts'

const SCHEMA = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json'
const FIXED_DATE = new Date(2026, 0, 1)

export async function createArchive(root: string, { files, folder }: Skill): Promise<Uint8Array<ArrayBuffer>> {
  const names = ['SKILL.md', ...files]
  const contents = await Promise.all(names.map((name) => readFile(join(root, 'skills', folder, name))))
  const entries = names.map((name, index) => [name, new Uint8Array(contents[index]!)])
  return new Uint8Array(zipSync(Object.fromEntries(entries), { mtime: FIXED_DATE }))
}

export async function createDiscoveryIndex(root: string, { skills }: Collection) {
  const entries = [...skills.values()].map(async (skill) => {
    const digest = createHash('sha256')
      .update(await createArchive(root, skill))
      .digest('hex')
    const { description, name } = skill
    return {
      description,
      digest: `sha256:${digest}`,
      name,
      type: 'archive',
      url: `/.well-known/agent-skills/${name}.zip`,
    }
  })
  return { $schema: SCHEMA, skills: await Promise.all(entries) }
}
