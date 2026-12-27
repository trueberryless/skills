import { DEFAULT_OPTIONS } from '../../lib/compose.ts'
import { readPicks, writePicks } from './picks.ts'
import { announce } from './status.ts'

const button = document.querySelector<HTMLButtonElement>('[data-add]')

if (button) {
  const id = button.dataset.add!
  const recommended = button.dataset.recommended!.split(' ')
  const read = () => readPicks() ?? { ids: recommended, options: DEFAULT_OPTIONS }
  const show = () => {
    const isPicked = read().ids.includes(id)
    button.setAttribute('aria-pressed', String(isPicked))
    button.querySelector('span')!.textContent = isPicked ? 'In your prompt' : 'Add to your prompt'
  }
  button.addEventListener('click', () => {
    const picks = read()
    const isPicked = picks.ids.includes(id)
    writePicks({ ...picks, ids: isPicked ? picks.ids.filter((entry) => entry !== id) : [...picks.ids, id] })
    show()
    announce(isPicked ? 'Removed from your prompt' : 'Added to your prompt')
  })
  show()
}
