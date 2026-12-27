import { drawBalloon, mix } from './balloon.ts'
import { createRandom } from './random.ts'
import { CELL, Screen } from './screen.ts'

const CLOUDS = [
  ['     .--.       ', '  .-(____).--.  ', ' (____________) '],
  ['   .---.    ', ' .(_____).  ', '(_________) '],
  ['  .--.  ', '(______)'],
]
const FAR = ['.-.', '( )', " ' "]

export function startHero(canvas: HTMLCanvasElement) {
  const random = createRandom(7)
  const stars = Array.from({ length: 150 }, () => ({
    char: '....``*+'[Math.floor(random() * 8)]!,
    phase: random() * 9,
    x: random(),
    y: random(),
  }))
  const clouds = Array.from({ length: 6 }, (_, index) => ({
    speed: 0.4 + random() * 0.7,
    sprite: CLOUDS[index % 3]!,
    x: random(),
    y: 0.3 + (index / 6) * 0.62,
  }))
  const state = { drag: 0, flame: 0, lift: 0, pointer: 0, speed: 0.28, turn: 0.4, wave: 0 }
  let last = 0

  const text = canvas.parentElement!.querySelector<HTMLElement>('.hero-text')!

  const screen = new Screen(canvas, (view, time) => {
    const delta = Math.min(0.1, Math.max(0, time - last))
    last = time
    const { cols, rows, theme } = view
    const isWide = cols * CELL.width >= 880
    const [width, height] = [cols * CELL.width, rows * CELL.height]
    const box = {
      bottom: text.offsetTop + text.offsetHeight,
      right: text.offsetLeft + text.offsetWidth,
      top: text.offsetTop,
    }
    const isBehindText = (col: number, row: number) =>
      col * CELL.width < box.right + 30 && row * CELL.height > box.top - 36 && row * CELL.height < box.bottom + 24

    if (theme.isNight) {
      for (const { char, phase, x, y } of stars) {
        if (isBehindText(x * cols, y * rows)) continue
        const twinkle = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 + phase))
        view.put(x * cols, y * rows, char, mix(theme.light, theme.bg, twinkle))
      }
    }
    drawDisc(view, isWide ? cols - 17 : cols - 7, isWide ? 9 : 8, isWide ? 58 : 34, time)

    for (const { speed, sprite, x, y } of clouds) {
      const col = ((x * (cols + 30) + time * speed) % (cols + 30)) - 15
      if (
        sprite.some((line, row) => isBehindText(col, y * rows + row) || isBehindText(col + line.length, y * rows + row))
      )
        continue
      view.print(
        col,
        y * rows,
        sprite.map((line) => line.replaceAll('_', '\u00a0')),
        theme.line,
      )
      view.print(col, y * rows, sprite, theme.isNight ? theme.line : theme.light)
    }

    state.flame = Math.max(0, state.flame - delta * 0.55)
    state.lift += (state.flame * 46 - state.lift) * delta * 1.4
    state.wave = Math.max(0, state.wave - delta)
    state.speed += (0.28 - state.speed) * delta * 0.8
    state.turn += (state.speed + state.drag) * delta
    const pulse = Math.max(0, Math.sin(time * 0.55) - 0.82) * 4

    view.print(isWide ? cols * 0.53 : 3, isWide ? rows * 0.17 : rows * 0.1, FAR, mix(theme.stripes[4]!, theme.bg, 0.8))
    if (isWide) view.print(cols * 0.93, rows * 0.62, FAR, mix(theme.stripes[0]!, theme.bg, 0.8))

    drawBalloon(view, {
      flame: Math.min(1, Math.max(state.flame, pulse)),
      radius: isWide ? Math.min(width * 0.155, height * 0.265) : Math.min(width * 0.24, height * 0.125),
      sway: Math.sin(time * 0.5) * 0.045 + state.pointer * 0.07,
      turn: state.turn,
      wave: state.wave > 0 && Math.floor(time * 3) % 2 === 0,
      x: (isWide ? width * 0.745 : width * 0.5) + Math.sin(time * 0.31) * 9,
      y: (isWide ? height * 0.38 : height * 0.19) + Math.sin(time * 0.62) * 8 - state.lift,
    })
  })

  const hero = canvas.parentElement!
  let dragX: number | undefined
  hero.addEventListener('pointermove', ({ clientX }) => {
    state.pointer = (clientX / window.innerWidth) * 2 - 1
    if (dragX === undefined) return
    state.turn -= (clientX - dragX) * 0.008
    state.speed = Math.max(-3, Math.min(3, (dragX - clientX) * 0.25))
    dragX = clientX
    if (screen.isStill) screen.render()
  })
  hero.querySelector('[data-balloon]')?.addEventListener('pointerdown', (event) => {
    dragX = (event as PointerEvent).clientX
  })
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, () => {
      dragX = undefined
    })
  }
  hero.querySelector('[data-balloon]')?.addEventListener('click', () => {
    state.flame = 1
    state.wave = 2.5
    if (screen.isStill) screen.render()
  })
}

function drawDisc(view: Screen, centerCol: number, centerRow: number, radius: number, time: number) {
  const { bg, isNight, light, stripes } = view.theme
  const [across, down] = [Math.ceil(radius / CELL.width), Math.ceil(radius / CELL.height)]
  for (let row = -down; row <= down; row++) {
    for (let col = -across; col <= across; col++) {
      const [x, y] = [(col * CELL.width) / radius, (row * CELL.height) / radius]
      const distance = Math.hypot(x, y)
      if (distance > 1) continue
      if (isNight && Math.hypot(x + 0.62, y + 0.22) < 0.98) continue
      const level = isNight ? 0.55 + x * 0.45 : 1 - distance * 0.5
      view.put(
        centerCol + col,
        centerRow + row,
        '-+*o%#@'[Math.min(6, Math.floor(level * 7))]!,
        mix(isNight ? light : stripes[1]!, bg, 0.5 + level * 0.5),
      )
    }
  }
  if (isNight) return
  for (let ray = 0; ray < 12; ray++) {
    const angle = (ray / 12) * Math.PI * 2 + time * 0.08
    for (const reach of [1.35, 1.6]) {
      view.put(
        centerCol + (Math.cos(angle) * radius * reach) / CELL.width,
        centerRow + (Math.sin(angle) * radius * reach) / CELL.height,
        reach < 1.5 ? '*' : '.',
        stripes[1]!,
      )
    }
  }
}
