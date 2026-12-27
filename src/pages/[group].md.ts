import type { APIRoute, GetStaticPaths } from 'astro'

import { createRecommendedPrompt } from '../../lib/markdown.ts'
import { collection, createTextResponse, SITE } from '../data.ts'

export const getStaticPaths = (() =>
  collection.groups.map(({ name }) => ({ params: { group: name } }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ params }) =>
  createTextResponse(createRecommendedPrompt(collection, params.group!, SITE))
