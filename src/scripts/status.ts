export function announce(text: string): void {
  const status = document.querySelector('#status')
  if (!status) return
  status.textContent = ''
  requestAnimationFrame(() => {
    status.textContent = text
  })
}
