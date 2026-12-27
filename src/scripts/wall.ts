import { getBorrowed, returnTools } from './borrow.ts'
import { announce } from './status.ts'

const MORNING = { from: 5, to: 11 }
const NIGHT = { from: 23, to: 4 }
const STAGGER_MS = 90

class ToolWall extends HTMLElement {
  connectedCallback() {
    const hour = new Date().getHours()
    this.classList.toggle('morning', hour >= MORNING.from && hour < MORNING.to)

    this.addEventListener('pointermove', ({ clientX }) => {
      const { left, width } = this.getBoundingClientRect()
      this.style.setProperty('--tilt', (((clientX - left) / width) * 2 - 1).toFixed(3))
    })
    this.addEventListener('pointerleave', () => this.style.removeProperty('--tilt'))
    for (const event of ['pointerenter', 'focusin']) {
      this.addEventListener(event, () => this.classList.add('awake'), { once: true })
    }
    document.addEventListener('borrow', (event) => this.#take((event as CustomEvent<string[]>).detail))
  }

  #take(names: string[]) {
    this.classList.add('awake')
    for (const [index, name] of names.entries()) {
      const sprite = this.querySelector<HTMLElement>(`[data-tool='${name}'] .sprite`)
      if (!sprite) continue
      sprite.style.animationDelay = `${index * STAGGER_MS}ms`
      sprite.classList.add('leaving')
      sprite.addEventListener('animationend', () => sprite.classList.remove('leaving'), { once: true })
    }
  }
}

customElements.define('tool-wall', ToolWall)

const note = document.querySelector<HTMLElement>('[data-note]')
if (note) {
  const text = note.querySelector('span')!
  const button = note.querySelector('button')!
  const initial = text.textContent
  const total = document.querySelectorAll('tool-wall [data-tool]:has(.take)').length

  const refresh = () => {
    const count = getBorrowed().length
    button.hidden = count === 0
    if (count === 0) text.textContent = initial
    else if (count === total) text.textContent = 'You took everything. Good, they were made to be used.'
    else text.textContent = `You borrowed ${count} of ${total} tools.`
  }
  button.addEventListener('click', () => {
    returnTools()
    announce('All tools are back on the wall.')
    document.querySelector<HTMLElement>('tool-wall .take')?.focus({ preventScroll: true })
  })
  document.addEventListener('borrow', refresh)
  refresh()
}

const hours = document.querySelector('[data-hours]')
const hour = new Date().getHours()
if (hours && (hour >= NIGHT.from || hour < NIGHT.to)) {
  hours.textContent = "It's late. The tools will still be here tomorrow."
}
