import { composeMegaPrompt, DEFAULT_OPTIONS } from '../../lib/compose.ts'
import type { Options, Task } from '../../lib/compose.ts'
import { startSky } from './ascii/sky.ts'
import { copyText, showCopied } from './copy.ts'
import { fade } from './fade.ts'
import { readPicks, writePicks } from './picks.ts'
import { announce } from './status.ts'

const list = document.querySelector<HTMLElement>('#list')
if (list) startBuilder(list)

function startBuilder(root: HTMLElement) {
  const boxes = [...root.querySelectorAll<HTMLInputElement>('[data-pick]')]
  const cards = [...root.querySelectorAll<HTMLElement>('[data-track]')]
  const filters = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')]
  const pickAll = root.querySelector<HTMLButtonElement>('[data-pick-all]')!
  const form = document.querySelector<HTMLFormElement>('#options')!
  const preview = document.querySelector<HTMLElement>('#preview')!
  const tray = document.querySelector<HTMLElement>('#tray')!
  const tracks = [...new Set(cards.map(({ dataset }) => dataset.track!))]
  const sky = startSky(document.querySelector<HTMLCanvasElement>('#sky')!)
  const ids = new Set(boxes.map(({ value }) => value))
  const stored = readPicks()
  let options: Options = stored?.options ?? DEFAULT_OPTIONS
  let data: Promise<PromptData> | undefined

  const load = () => {
    data ??= fetch('/prompts.json').then((response) => {
      if (!response.ok) throw new Error('Failed to load the prompts.')
      return response.json() as Promise<PromptData>
    })
    data.catch(() => {
      data = undefined
    })
    return data
  }
  const compose = async () => {
    const { intro, site, tasks } = await load()
    const picked = new Set(getPicked())
    return composeMegaPrompt({ intro, options, site, tasks: tasks.filter(({ id }) => picked.has(id)) })
  }
  const getPicked = () => boxes.filter(({ checked }) => checked).map(({ value }) => value)

  function pick(isPicked: (box: HTMLInputElement) => boolean) {
    for (const box of boxes) box.checked = isPicked(box)
  }

  const getShown = () => boxes.filter((_box, index) => !cards[index]!.hidden)
  const areShownPicked = () => getShown().every(({ checked }) => checked)
  const labelPickAll = () => {
    pickAll.firstElementChild!.textContent = areShownPicked() ? 'Unpick all' : 'Pick all'
  }

  function update() {
    const picked = getPicked()
    labelPickAll()
    for (const element of document.querySelectorAll('[data-count]')) element.textContent = String(picked.length)
    for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy-mega]'))
      button.disabled = picked.length === 0
    const position = new Map(boxes.map(({ value }, index) => [value, index]))
    sky.show(
      picked.map((id) => ({
        id,
        slot: position.get(id)!,
        track: tracks.indexOf(cards[position.get(id)!]!.dataset.track!),
      })),
    )
    writePicks({ ids: picked, options })
    void showPreview(picked.length)
  }

  async function showPreview(count: number) {
    const words = document.querySelector('#words')!
    if (count === 0) {
      preview.textContent = 'Nothing picked yet. Choose a few tasks above, or start with the recommended ones.'
      words.textContent = ''
      return
    }
    try {
      const text = await compose()
      preview.textContent = text
      words.textContent = `${text.split(/\s+/).length.toLocaleString('en')} words`
    } catch {
      preview.textContent = 'The preview could not load. Copying tries again.'
    }
  }

  function filter(track: string) {
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === track))
    let count = 0
    for (const card of cards) {
      card.hidden = track !== 'all' && card.dataset.track !== track
      if (!card.hidden) count++
    }
    labelPickAll()
    announce(`${count} prompts`)
  }

  function showTopic(track: string) {
    filter(track)
    const url = new URL(window.location.href)
    if (track === 'all') url.searchParams.delete('topic')
    else url.searchParams.set('topic', track)
    history.replaceState(null, '', url)
  }

  if (stored) pick(({ value }) => stored.ids.includes(value))
  for (const input of form.elements) {
    if (!(input instanceof HTMLInputElement)) continue
    if (input.type === 'checkbox') input.checked = options[input.name as 'commits']
    else input.checked = (input.value === 'new') === options.isNew
  }

  for (const button of filters) button.addEventListener('click', () => showTopic(button.dataset.filter!))
  for (const link of root.querySelectorAll<HTMLElement>('[data-topic]')) {
    link.addEventListener('click', (event) => {
      event.preventDefault()
      void fade(() => {
        showTopic(link.dataset.topic!)
        document.querySelector('#prompts')?.scrollIntoView()
      })
    })
  }
  const topic = new URLSearchParams(window.location.search).get('topic')
  if (topic && tracks.includes(topic)) filter(topic)
  for (const box of boxes) box.addEventListener('change', update)
  form.addEventListener('submit', (event) => event.preventDefault())
  form.addEventListener('change', ({ target }) => {
    const values = new FormData(form)
    const isNew = values.get('start') === 'new'
    options = {
      commits: values.has('commits'),
      decides: values.has('decides'),
      isNew,
      packages: values.has('packages'),
      plans: values.has('plans'),
    }
    if ((target as HTMLInputElement).name === 'start') recommend()
    update()
  })

  const recommend = () => pick(({ dataset }) => dataset.pick!.split(' ').includes(options.isNew ? 'new' : 'existing'))
  const presets: Record<string, () => void> = {
    all: () => pick(() => true),
    none: () => pick(() => false),
    recommended: recommend,
  }
  const announcePicked = () => announce(`${getPicked().length} of ${ids.size} tasks picked`)
  pickAll.addEventListener('click', () => {
    const isPicked = !areShownPicked()
    for (const box of getShown()) box.checked = isPicked
    update()
    announcePicked()
  })
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-preset]')) {
    button.addEventListener('click', () => {
      presets[button.dataset.preset!]!()
      update()
      announcePicked()
    })
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy-mega]')) {
    button.addEventListener('click', async () => {
      if (!(await copyText(compose()))) return
      showCopied(button)
      sky.launch()
    })
  }

  let isInList = false
  let isInBuilder = false
  const refreshTray = () => tray.toggleAttribute('data-shown', isInList && !isInBuilder)
  new IntersectionObserver(
    ([entry]) => {
      isInList = Boolean(entry?.isIntersecting)
      refreshTray()
    },
    { rootMargin: '-35% 0px -20%' },
  ).observe(root)
  new IntersectionObserver(([entry]) => {
    isInBuilder = Boolean(entry?.isIntersecting)
    refreshTray()
  }).observe(document.querySelector('#builder')!)

  update()
}

interface PromptData {
  intro: string
  site: string
  tasks: Task[]
}
