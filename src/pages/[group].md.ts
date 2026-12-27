import type { APIRoute, GetStaticPaths } from 'astro'

import { createPrompt } from '../../lib/prompt.ts'
import { collection, createTextResponse, SITE } from '../data.ts'

export const getStaticPaths = (() =>
  collection.groups.map((group) => ({ params: { group: group.name }, props: { group } }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) => createTextResponse(createPrompt(collection, props.group, SITE))
