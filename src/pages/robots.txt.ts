import type { APIRoute } from 'astro'

import { createTextResponse, SITE } from '../data.ts'

export const GET: APIRoute = () =>
  createTextResponse(`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`, 'text/plain')
