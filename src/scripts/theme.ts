import { announce } from './status.ts'
import { readValue, writeValue } from './storage.ts'

const root = document.documentElement
const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)')

document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  const update = () => {
    root.dataset.theme = theme
  }
  if (isCalm.matches || !document.startViewTransition) update()
  else document.startViewTransition(update)
  writeValue('theme', theme)
  announce(theme === 'dark' ? 'Night' : 'Day')
})

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ({ matches }) => {
  if (!readValue('theme')) root.dataset.theme = matches ? 'dark' : 'light'
})
