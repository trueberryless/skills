import { fade } from './fade.ts'

if ('navigation' in window) {
  window.navigation.addEventListener('navigate', (event) => {
    if (!event.hashChange || !event.canIntercept || event.downloadRequest !== null) return
    const { hash } = new URL(event.destination.url)
    event.intercept({
      focusReset: 'manual',
      handler: () =>
        fade(() => {
          event.scroll()
          const target = document.querySelector<HTMLElement>(`[id="${CSS.escape(hash.slice(1))}"]`)
          if (!target) return
          target.tabIndex = -1
          target.focus({ preventScroll: true })
        }),
      scroll: 'manual',
    })
  })
}
