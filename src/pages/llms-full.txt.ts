import type { APIRoute } from 'astro'

import { createFullText } from '../../lib/markdown.ts'
import { collection, createTextResponse, SITE } from '../data.ts'

export const GET: APIRoute = () => createTextResponse(createFullText(collection, SITE), 'text/plain')
