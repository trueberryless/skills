export const DEFAULT_OPTIONS: Options = { commits: false, decides: true, isNew: true, packages: false, plans: true }

export function composeTask(task: Task, site: string): string {
  return `${[
    `# ${task.title}`,
    task.ask && `Ask me before you start. ${task.ask}`,
    task.body,
    `If this is already done or doesn't fit, say so in one line and stop. Don't push, deploy or publish anything.`,
    createFooter(task, site),
  ]
    .filter(Boolean)
    .join('\n\n')}\n`
}

export function composeMegaPrompt({ intro, options, site, tasks }: MegaPrompt): string {
  const rules = getRules(
    options,
    tasks.some(({ ask }) => ask),
  ).map((rule, index) => `${index + 1}. ${rule}`)
  const sections = tasks.map((task, index) =>
    [
      `## Task ${index + 1} of ${tasks.length}: ${task.title}`,
      task.ask && `**Ask me first.** ${task.ask}`,
      task.body,
      createFooter(task, site),
    ]
      .filter(Boolean)
      .join('\n\n'),
  )
  return `${[intro, '## How we work', rules.join('\n'), ...sections].join('\n\n')}\n`
}

export function isRecommended(task: Task, isNew: boolean): boolean {
  return !task.ask && task.fits.includes(isNew ? 'new' : 'existing')
}

function getRules({ commits, decides, isNew, packages, plans }: Options, hasQuestions: boolean): string[] {
  return [
    isNew
      ? 'This is a new app. Build the smallest version that does the main thing, then grow it task by task.'
      : 'This app exists already. Read its code first and keep its conventions. Skip what is already done, and say so in one line.',
    plans
      ? 'Show me a short plan of all tasks before you start, and wait for my yes.'
      : 'Start with the first task right away. Tell me in one line what you are doing.',
    'Take the tasks in order. After each one, run the app and the checks, and look at the result before you go on.',
    ...(hasQuestions
      ? [
          "Some tasks say that you ask me first. Explain what they change, and wait. If you can't ask, skip them and list them at the end.",
        ]
      : []),
    decides
      ? 'Decide small things yourself, and list those decisions at the end.'
      : 'Ask me whenever there is more than one sensible way.',
    packages
      ? 'Add a package when it saves real work, and tell me which one and why.'
      : 'Ask me before you add a package that no task names.',
    commits
      ? 'Commit after each task, with a short message.'
      : "Don't commit. I look at the changes and do that myself.",
    'Look things up instead of guessing. airspace and private spaces are young: https://getair.space/llms.txt and https://atproto.com/guides/spaces.',
    'Never push, deploy, publish or change anything outside this folder. Give me the commands. Never ask for a password here.',
    "At the end, tell me what works, what you tested and what you couldn't test.",
  ]
}

function createFooter({ skill, sources }: Task, site: string): string {
  const links = sources.filter(({ url }) => !url.startsWith(site)).map(({ label, url }) => `- ${label}: ${url}`)
  return ['Read more if you need it:', `- The whole skill: ${site}/skills/${skill}.md`, ...links].join('\n')
}

export interface MegaPrompt {
  intro: string
  options: Options
  site: string
  tasks: Task[]
}

export interface Options {
  commits: boolean
  decides: boolean
  isNew: boolean
  packages: boolean
  plans: boolean
}

export interface Task {
  ask?: string
  body: string
  effort: 'large' | 'medium' | 'small'
  fits: ('existing' | 'new')[]
  id: string
  result: string
  skill: string
  sources: { label: string; url: string }[]
  summary: string
  title: string
  track: string
}

export interface Track {
  icon: string
  id: string
  title: string
}
