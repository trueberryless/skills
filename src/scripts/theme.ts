import { announce } from './status.ts'
import { readValue, writeValue } from './storage.ts'

const root = document.documentElement
const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)')

for (const button of document.querySelectorAll('[data-theme-toggle]')) button.addEventListener('click', toggleTheme)

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ({ matches }) => {
  if (!readValue('localStorage', 'theme')) root.dataset.theme = matches ? 'dark' : 'light'
})

function toggleTheme() {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  const update = () => {
    root.dataset.theme = theme
  }
  if (isCalm.matches || !document.startViewTransition) update()
  else document.startViewTransition(update)
  writeValue('localStorage', 'theme', theme)
  announce(theme === 'dark' ? 'Dark mode' : 'Light mode')
}
