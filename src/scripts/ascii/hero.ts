import { drawBalloon, mix } from './balloon.ts'
import { drawClouds } from './clouds.ts'
import { createRandom } from './random.ts'
import { CELL, Screen } from './screen.ts'

const CLOUDS = [
  ['     .--.       ', '  .-(____).--.  ', ' (____________) '],
  ['   .---.    ', ' .(_____).  ', '(_________) '],
  ['  .--.  ', '(______)'],
]
const ESCAPE_CLICKS = 5
const FAR = ['.-.', '( )', " ' "]
const FLEET_SECONDS = 14
const SECRET = 'fly'
const SHOOTING_STAR_EVERY = 23

export function startHero(canvas: HTMLCanvasElement) {
  const hero = canvas.parentElement!
  const text = hero.querySelector<HTMLElement>('.hero-text')!
  const random = createRandom(7)
  const stars = Array.from({ length: 170 }, () => ({
    char: '....``*+'[Math.floor(random() * 8)]!,
    phase: random() * 9,
    x: random(),
    y: random(),
  }))
  const clouds = Array.from({ length: 6 }, (_, index) => ({
    speed: 0.4 + random() * 0.7,
    sprite: CLOUDS[index % 3]!,
    x: random(),
    y: 0.3 + (index / 6) * 0.6,
  }))
  const state = { clicks: 0, escape: -1, flame: 0, fleet: 0, lift: 0, pointer: 0, speed: 0.28, turn: 0.4, wave: 0 }
  let disc = { radius: 0, x: 0, y: 0 }
  let last = 0

  const screen = new Screen(canvas, (view, time) => {
    const delta = Math.min(0.1, Math.max(0, time - last))
    last = time
    const { cols, rows, theme } = view
    const [width, height] = [canvas.clientWidth, hero.clientHeight]
    const isWide = width >= 880
    const box = {
      bottom: text.offsetTop + text.offsetHeight,
      right: text.offsetLeft + text.offsetWidth,
      top: text.offsetTop,
    }
    const isBehindText = (col: number, row: number) =>
      col * CELL.width < box.right + 30 && row * CELL.height > box.top - 36 && row * CELL.height < box.bottom + 24
    disc = {
      radius: isWide ? 58 : 34,
      x: width - (isWide ? 150 : 62),
      y: isWide ? 150 : 130,
    }

    if (theme.isNight) {
      for (const { char, phase, x, y } of stars) {
        if (isBehindText(x * cols, y * rows)) continue
        const twinkle = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 + phase))
        view.put(x * cols, y * rows, char, mix(theme.light, theme.bg, twinkle))
      }
      drawShootingStar(view, time, width, height)
      drawDisc(view, disc, time)
      for (const { speed, sprite, x, y } of clouds) {
        const col = ((x * (cols + 30) + time * speed) % (cols + 30)) - 15
        const row = (y * height) / CELL.height
        if (
          sprite.some((line, index) => isBehindText(col, row + index) || isBehindText(col + line.length, row + index))
        )
          continue
        view.print(
          col,
          row,
          sprite.map((line) => line.replaceAll('_', '\u00a0')),
          theme.line,
        )
        view.print(col, row, sprite, theme.line)
      }
    } else {
      drawDisc(view, disc, time)
      drawClouds(view, time, (x, y) => {
        const [dx, dy] = [Math.max(0, x - box.right), Math.max(0, box.top - 20 - y, y - box.bottom - 20)]
        const nearText = Math.max(0, 1 - Math.hypot(dx, dy) / 170)
        const nearDisc = Math.max(0, 1 - Math.hypot(x - disc.x, y - disc.y) / 190)
        return 0.52 + nearText * 0.4 + nearDisc * 0.16
      })
      drawBirds(view, time, isWide)
    }

    state.flame = Math.max(0, state.flame - delta * 0.55)
    state.lift += (state.flame * 46 - state.lift) * delta * 1.4
    state.wave = Math.max(0, state.wave - delta)
    state.clicks = Math.max(0, state.clicks - delta * 0.6)
    state.speed += (0.28 - state.speed) * delta * 0.8
    state.turn += state.speed * delta
    const pulse = Math.max(0, Math.sin(time * 0.55) - 0.82) * 4

    let away = 0
    if (state.escape >= 0) {
      state.escape += delta
      const travel = height * 1.5
      if (state.escape < 4) away = (state.escape / 4) ** 2 * travel
      else if (state.escape < 9) away = -((1 - (state.escape - 4) / 5) ** 2) * travel
      else state.escape = -1
    }

    view.print(
      isWide ? cols * 0.53 : 3,
      (isWide ? height * 0.17 : height * 0.1) / CELL.height,
      FAR,
      mix(theme.stripes[4]!, theme.bg, 0.8),
    )
    if (isWide) view.print(cols * 0.93, (height * 0.62) / CELL.height, FAR, mix(theme.stripes[0]!, theme.bg, 0.8))

    if (state.fleet > 0) {
      state.fleet = Math.max(0, state.fleet - delta)
      const age = FLEET_SECONDS - state.fleet
      for (const [index, { x, y }] of stars.slice(0, 26).entries()) {
        const row = rows + 3 - (age - y * 4) * (rows / 8)
        const color = theme.stripes[[0, 1, 4, 3, 5][index % 5]!]!
        view.print(x * cols, row, [' .-. ', '(|:|)', ' \\_/ ', '  u  '], color)
      }
    }

    drawBalloon(view, {
      flame: Math.min(1, Math.max(state.flame, pulse, state.escape >= 0 && state.escape < 4 ? 1 : 0)),
      radius: isWide ? Math.min(width * 0.155, height * 0.265) : Math.min(width * 0.24, height * 0.125),
      sway: Math.sin(time * 0.5) * 0.045 + state.pointer * 0.07,
      turn: state.turn,
      wave: state.wave > 0 && Math.floor(time * 3) % 2 === 0,
      x: (isWide ? width * 0.745 : width * 0.5) + Math.sin(time * 0.31) * 9,
      y: (isWide ? height * 0.38 : height * 0.19) + Math.sin(time * 0.62) * 8 - state.lift - away,
    })
  })

  const balloon = hero.querySelector<HTMLElement>('[data-balloon]')!
  const isOnDisc = (event: MouseEvent) => {
    const { left, top } = canvas.getBoundingClientRect()
    return Math.hypot(event.clientX - left - disc.x, event.clientY - top - disc.y) < disc.radius * 1.15
  }
  let dragX: number | undefined
  hero.addEventListener('pointermove', (event) => {
    const { clientX } = event
    state.pointer = (clientX / window.innerWidth) * 2 - 1
    hero.style.cursor = isOnDisc(event) ? 'pointer' : ''
    balloon.style.cursor = isOnDisc(event) ? 'pointer' : ''
    if (dragX === undefined) return
    state.turn -= (clientX - dragX) * 0.008
    state.speed = Math.max(-3, Math.min(3, (dragX - clientX) * 0.25))
    dragX = clientX
    if (screen.isStill) screen.render()
  })
  hero.addEventListener('click', (event) => {
    if (isOnDisc(event)) document.querySelector<HTMLButtonElement>('[data-theme-toggle]')?.click()
  })
  balloon.addEventListener('pointerdown', ({ clientX }) => {
    dragX = clientX
  })
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, () => {
      dragX = undefined
    })
  }
  balloon.addEventListener('click', (event) => {
    if (isOnDisc(event)) return
    state.flame = 1
    state.wave = 2.5
    state.clicks++
    if (state.clicks > ESCAPE_CLICKS - 1 && state.escape < 0) {
      state.clicks = 0
      state.escape = 0
    }
    if (screen.isStill) screen.render()
  })

  let typed = ''
  window.addEventListener('keydown', ({ key, target }) => {
    if (target instanceof HTMLInputElement && target.type === 'text') return
    typed = `${typed}${key.toLowerCase()}`.slice(-SECRET.length)
    if (typed !== SECRET) return
    state.fleet = FLEET_SECONDS
    window.scrollTo({ behavior: screen.isStill ? 'instant' : 'smooth', top: 0 })
  })
}

function drawBirds(view: Screen, time: number, isWide: boolean) {
  const lead = ((time * 5) % (view.cols * 1.6)) - 10
  const row = (isWide ? 9 : 7) + Math.sin(time * 0.4) * 1.5
  for (const [index, [x, y]] of [
    [0, 0],
    [-3, 1],
    [-3, -1],
    [-6, 2],
    [-6, -2],
  ].entries()) {
    view.put(lead + x!, row + y!, Math.floor(time * 4 + index) % 3 === 0 ? '-' : 'v', view.theme.text)
  }
}

function drawDisc(view: Screen, { radius, x: centerX, y: centerY }: Disc, time: number) {
  const { bg, isNight, light, stripes } = view.theme
  const [centerCol, centerRow] = [centerX / CELL.width, centerY / CELL.height]
  const [across, down] = [Math.ceil(radius / CELL.width), Math.ceil(radius / CELL.height)]
  for (let row = -down; row <= down; row++) {
    for (let col = -across; col <= across; col++) {
      const [x, y] = [(col * CELL.width) / radius, (row * CELL.height) / radius]
      const distance = Math.hypot(x, y)
      if (distance > 1) continue
      if (isNight && Math.hypot(x + 0.62, y + 0.22) < 0.98) continue
      const level = isNight ? 0.55 + x * 0.45 : 1 - distance * 0.4
      const char = '-+*o%#@'[Math.min(6, Math.floor(level * 7))]!
      view.put(
        centerCol + col,
        centerRow + row,
        char,
        isNight ? mix(light, bg, 0.5 + level * 0.5) : mix('#ffd23c', '#f08a1c', level),
      )
    }
  }
  if (isNight) return
  for (let ray = 0; ray < 14; ray++) {
    const angle = (ray / 14) * Math.PI * 2 + time * 0.08
    for (const reach of [1.35, 1.62, 1.9]) {
      const [x, y] = [Math.cos(angle) * radius * reach, Math.sin(angle) * radius * reach]
      view.put(centerCol + x / CELL.width, centerRow + y / CELL.height, reach < 1.5 ? '*' : '.', stripes[1]!)
    }
  }
}

function drawShootingStar(view: Screen, time: number, width: number, height: number) {
  const round = Math.floor(time / SHOOTING_STAR_EVERY)
  const age = (time % SHOOTING_STAR_EVERY) - (SHOOTING_STAR_EVERY - 1.2)
  if (age < 0) return
  const random = createRandom(round + 11)
  random()
  const [x, y] = [width * (0.25 + random() * 0.5), height * random() * 0.25]
  for (let tail = 0; tail < 9; tail++) {
    const along = age * 420 - tail * 13
    if (along < 0) continue
    view.put(
      (x + along) / CELL.width,
      (y + along * 0.42) / CELL.height,
      '*+=--...'[tail] ?? '.',
      mix(view.theme.light, view.theme.bg, (1 - tail / 9) * (1.2 - age)),
    )
  }
}

interface Disc {
  radius: number
  x: number
  y: number
}
