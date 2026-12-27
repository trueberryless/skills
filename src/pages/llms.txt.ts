import type { APIRoute } from 'astro'

import { createIndex } from '../../lib/prompt.ts'
import { collection, createTextResponse, SITE } from '../data.ts'

export const GET: APIRoute = () => createTextResponse(createIndex(collection, SITE), 'text/plain')
