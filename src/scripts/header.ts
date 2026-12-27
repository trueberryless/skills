const CURVE = 12

const header = document.querySelector('.header')
const filters = document.querySelector<HTMLElement>('.filters')
const list = document.querySelector('.filters + .frame')

function update() {
  header?.toggleAttribute('data-scrolled', window.scrollY > 8)
  if (filters && list) updateDock(filters, list)
}

function updateDock(bar: HTMLElement, frame: Element) {
  const { position, top } = getComputedStyle(bar)
  const barBox = bar.getBoundingClientRect()
  const distance = barBox.top - Number.parseFloat(top)
  if (position !== 'sticky' || distance > 0.5) {
    delete bar.dataset.dock
    return
  }
  bar.dataset.dock = distance < -0.5 ? 'leaving' : 'flush'

  const frameBox = frame.getBoundingClientRect()
  const room = Math.min(barBox.bottom - frameBox.top, frameBox.bottom - barBox.bottom)
  const curve = Math.min(CURVE, Math.max(-CURVE, room - CURVE))
  bar.style.setProperty('--outwards', `${Math.max(0, curve)}px`)
  bar.style.setProperty('--inwards', `${Math.max(0, -curve)}px`)
}

window.addEventListener('scroll', update, { passive: true })
window.addEventListener('resize', update)
if (list) new ResizeObserver(update).observe(list)
update()
