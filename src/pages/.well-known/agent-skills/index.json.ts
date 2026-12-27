import type { APIRoute } from 'astro'

import { createDiscoveryIndex } from '../../../../lib/discovery.ts'
import { collection, ROOT } from '../../../data.ts'

export const GET: APIRoute = async () => Response.json(await createDiscoveryIndex(ROOT, collection))
