import type { APIRoute } from 'astro'

import { group, SITE, tasks } from '../data.ts'

export const GET: APIRoute = () => Response.json({ intro: group.body.trim(), site: SITE, tasks })
