import { announce } from './status.ts'

const RESET_MS = 2000

export async function copyText(text: Promise<string> | string): Promise<boolean> {
  try {
    if (typeof ClipboardItem === 'undefined') await navigator.clipboard.writeText(await text)
    else {
      const blob = Promise.resolve(text).then((value) => new Blob([value], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
    }
  } catch {
    announce("That didn't work. Open the Markdown version and copy it from there.")
    return false
  }
  announce('Copied')
  return true
}

export function showCopied(button: HTMLElement) {
  clearTimeout(timers.get(button))
  button.dataset.copied = ''
  timers.set(
    button,
    setTimeout(() => delete button.dataset.copied, RESET_MS),
  )
}

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()
const texts = new Map<string, Promise<string>>()

for (const button of document.querySelectorAll<HTMLElement>('[data-copy], [data-copy-url]')) {
  const { copy, copyUrl } = button.dataset
  const load = () => (copyUrl ? loadText(copyUrl) : Promise.resolve(copy!))
  for (const type of ['pointerenter', 'focus']) button.addEventListener(type, () => void load().catch(() => {}))
  button.addEventListener('click', async () => {
    if (await copyText(load())) showCopied(button)
  })
}

function loadText(url: string): Promise<string> {
  const known = texts.get(url)
  if (known) return known
  const text = fetch(url).then((response) => {
    if (!response.ok) throw new Error(`Failed to load \`${url}\`.`)
    return response.text()
  })
  texts.set(url, text)
  text.catch(() => texts.delete(url))
  return text
}
