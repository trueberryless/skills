;(() => {
  const read = (storage, key) => {
    try {
      return window[storage].getItem(key)
    } catch {
      return null
    }
  }
  const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = read('localStorage', 'theme') ?? (isDark ? 'dark' : 'light')

  const style = document.createElement('style')
  style.id = 'borrowed'
  style.textContent = (read('sessionStorage', 'borrowed') ?? '')
    .split(' ')
    .filter((name) => /^[a-z0-9-]+$/.test(name))
    .map((name) => `[data-tool='${name}']{--borrowed:1}`)
    .join('')
  document.head.append(style)
})()
