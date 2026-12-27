import type { APIRoute, GetStaticPaths } from 'astro'

import { createArchive } from '../../../../lib/discovery.ts'
import { collection, ROOT } from '../../../data.ts'

export const getStaticPaths = (() =>
  [...collection.skills.values()].map((skill) => ({
    params: { name: skill.name },
    props: { skill },
  }))) satisfies GetStaticPaths

export const GET: APIRoute = async ({ props }) =>
  new Response(await createArchive(ROOT, props.skill), { headers: { 'content-type': 'application/zip' } })
