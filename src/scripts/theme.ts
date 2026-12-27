import { fade } from './fade.ts'
import { announce } from './status.ts'
import { readValue, writeValue } from './storage.ts'

const root = document.documentElement

document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  void fade(() => {
    root.dataset.theme = theme
  })
  writeValue('theme', theme)
  announce(theme === 'dark' ? 'Night' : 'Day')
})

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ({ matches }) => {
  if (!readValue('theme')) root.dataset.theme = matches ? 'dark' : 'light'
})
