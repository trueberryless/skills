;(() => {
  let theme = null
  try {
    theme = localStorage.getItem('theme')
  } catch {
    theme = null
  }
  const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = theme ?? (isDark ? 'dark' : 'light')
})()
