import type { APIRoute, GetStaticPaths } from 'astro'

import { createSkillText } from '../../../lib/markdown.ts'
import { collection, createTextResponse, SITE } from '../../data.ts'

export const getStaticPaths = (() =>
  [...collection.skills.values()].map((skill) => ({
    params: { name: skill.name },
    props: { skill },
  }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) => createTextResponse(`${createSkillText(props.skill, SITE)}\n`)
