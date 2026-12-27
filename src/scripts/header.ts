const header = document.querySelector('.header')

function update() {
  header?.toggleAttribute('data-scrolled', window.scrollY > 8)
}

window.addEventListener('scroll', update, { passive: true })
update()
