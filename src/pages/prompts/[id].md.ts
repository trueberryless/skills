import type { APIRoute, GetStaticPaths } from 'astro'

import { composeTask } from '../../../lib/compose.ts'
import { createTextResponse, SITE, tasks } from '../../data.ts'

export const getStaticPaths = (() =>
  tasks.map((task) => ({ params: { id: task.id }, props: { task } }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) => createTextResponse(composeTask(props.task, SITE))
