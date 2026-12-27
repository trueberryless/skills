import { borrowTools } from './borrow.ts'
import { announce } from './status.ts'

const RESET_MS = 2000

class CopyButton extends HTMLElement {
  #loading: Promise<string> | undefined
  #timer: ReturnType<typeof setTimeout> | undefined

  connectedCallback() {
    this.addEventListener('pointerenter', () => void this.#load().catch(() => {}))
    this.addEventListener('focusin', () => void this.#load().catch(() => {}))
    this.querySelector('button')?.addEventListener('click', () => void this.#copy())
  }

  #load(): Promise<string> {
    const { text, url } = this.dataset
    if (text) return Promise.resolve(text)
    this.#loading ??= fetchText(url!).catch((error: unknown) => {
      this.#loading = undefined
      throw error
    })
    return this.#loading
  }

  async #copy() {
    clearTimeout(this.#timer)
    try {
      await writeToClipboard(this.#load())
    } catch {
      this.dataset.state = 'failed'
      announce("That didn't work. Open the text as Markdown and copy it from there.")
      if (this.dataset.url) window.location.assign(this.dataset.url)
      return
    }
    this.dataset.state = 'copied'
    announce('Copied')
    borrowTools(this.dataset.takes?.split(' ') ?? [])
    this.#timer = setTimeout(() => delete this.dataset.state, RESET_MS)
  }
}

customElements.define('copy-button', CopyButton)

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load \`${url}\`.`)
  return response.text()
}

async function writeToClipboard(text: Promise<string>) {
  if (typeof ClipboardItem === 'undefined') return navigator.clipboard.writeText(await text)
  const blob = text.then((value) => new Blob([value], { type: 'text/plain' }))
  await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
}
