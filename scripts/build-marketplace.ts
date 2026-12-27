import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { createMarketplace, getProblems, loadCollection } from '../lib/collection.ts'

const ROOT = join(import.meta.dirname, '..')
const FOLDER = join(ROOT, '.claude-plugin')
const FILE = join(FOLDER, 'marketplace.json')

const collection = await loadCollection(ROOT)
const problems = getProblems(collection)
const content = `${JSON.stringify(createMarketplace(collection), null, 2)}\n`

if (process.argv.includes('--check')) {
  const current = await readFile(FILE, 'utf8').catch(() => '')
  if (JSON.stringify(JSON.parse(current || 'null')) !== JSON.stringify(JSON.parse(content)))
    problems.push('.claude-plugin/marketplace.json is outdated. Run `pnpm skills:build`.')
} else {
  await mkdir(FOLDER, { recursive: true })
  await writeFile(FILE, content)
}

for (const problem of problems) console.error(problem)
if (problems.length > 0) process.exitCode = 1
