import { readValue, writeValue } from './storage.ts'

const KEY = 'borrowed'

export function getBorrowed(): string[] {
  return readValue('sessionStorage', KEY)?.split(' ').filter(Boolean) ?? []
}

export function borrowTools(names: string[]): void {
  const borrowed = getBorrowed()
  const taken = names.filter((name) => !borrowed.includes(name))
  if (taken.length > 0) update([...borrowed, ...taken], taken)
}

export function returnTools(): void {
  update([], [])
}

function update(borrowed: string[], taken: string[]) {
  writeValue('sessionStorage', KEY, borrowed.join(' '))
  const style = document.querySelector('#borrowed')
  if (style) style.textContent = borrowed.map((name) => `[data-tool='${name}']{--borrowed:1}`).join('')
  document.dispatchEvent(new CustomEvent<string[]>('borrow', { detail: taken }))
}
