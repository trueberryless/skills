import type { APIRoute } from 'astro'

import { collection, createTextResponse, SITE } from '../data.ts'

export const GET: APIRoute = () => {
  const paths = [
    '/',
    '/skills',
    ...[...collection.tasks.keys()].map((id) => `/prompts/${id}`),
    ...[...collection.skills.keys()].map((name) => `/skills/${name}`),
    '/privacy',
  ]
  const urls = paths.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')
  return createTextResponse(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    'application/xml',
  )
}
