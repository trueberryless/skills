const header = document.querySelector('.header')
const filters = document.querySelector<HTMLElement>('.filters')

function update() {
  header?.toggleAttribute('data-scrolled', window.scrollY > 8)
  if (filters) updateDock(filters)
}

function updateDock(element: HTMLElement) {
  const { position, top } = getComputedStyle(element)
  const distance = element.getBoundingClientRect().top - Number.parseFloat(top)
  if (position !== 'sticky' || distance > 0.5) delete element.dataset.dock
  else element.dataset.dock = distance < -0.5 ? 'leaving' : 'flush'
}

window.addEventListener('scroll', update, { passive: true })
window.addEventListener('resize', update)
update()
