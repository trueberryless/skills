import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { APIRoute, GetStaticPaths } from 'astro'

import { collection, createTextResponse, ROOT } from '../../../data.ts'

export const getStaticPaths = (() =>
  [...collection.skills.values()].flatMap(({ files, name }) =>
    files.map((file) => ({ params: { file, name } })),
  )) satisfies GetStaticPaths

export const GET: APIRoute = async ({ params }) =>
  createTextResponse(await readFile(join(ROOT, 'skills', params.name!, params.file!), 'utf8'), 'text/plain')
