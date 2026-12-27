import { fade } from '../fade.ts'
import { drawBalloon, mix, MOUTH } from './balloon.ts'
import { createRandom } from './random.ts'
import { CELL, Screen } from './screen.ts'
import { Spin } from './spin.ts'

const CLOUDS = [
  ['     .--.       ', '  .-(____).--.  ', ' (____________) '],
  ['   .---.    ', ' .(_____).  ', '(_________) '],
  ['  .--.  ', '(______)'],
]
const DRAG_START = 6
const ESCAPE_CLICKS = 5
const FAR = ['.-.', '( )', " ' "]
const FLEET_SECONDS = 14
const GAME_MS = 650
const GAME_SPINS = 3
const MAX_SPARKS = 70
const SECRET = 'fly'
const HEADER = 64
const BASKET = 96
const GAP = 12
const SHOOTING_STAR_EVERY = 23

const wide = window.matchMedia('(width >= 55rem), (width >= 36rem) and (height < 30rem)')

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
  const state = { clicks: 0, escape: -1, flame: 0, fleet: 0, lift: 0, pointer: 0, wave: 0 }
  const spin = new Spin()
  let isAway = false
  let pose = { flame: 0, radius: 1, sway: 0, turn: 0, wave: false, x: 0, y: 0 }
  let sparks: Spark[] = []
  let disc = { radius: 0, x: 0, y: 0 }
  let last = 0

  const screen = new Screen(canvas, (view, time) => {
    const delta = Math.min(0.1, Math.max(0, time - last))
    last = time
    const { cols, rows, theme } = view
    const [width, height] = [canvas.clientWidth, hero.clientHeight]
    const isWide = wide.matches
    const isLarge = width >= 880
    const [heroBox, textBox] = [hero.getBoundingClientRect(), text.getBoundingClientRect()]
    const box = {
      bottom: textBox.bottom - heroBox.top,
      right: textBox.right,
      top: textBox.top - heroBox.top,
    }
    const free = (isWide ? height : box.top) - HEADER - BASKET - 3 * GAP
    const radius = Math.max(
      24,
      Math.min(width * (isWide ? 0.155 : 0.24), isWide ? height * 0.265 : Infinity, free / (1 + MOUTH)),
    )
    const isBehindText = (col: number, row: number) =>
      col * CELL.width < box.right + 30 && row * CELL.height > box.top - 36 && row * CELL.height < box.bottom + 24
    disc = {
      radius: isLarge ? 58 : 34,
      x: width - (isLarge ? 150 : 62),
      y: isLarge ? 150 : 130,
    }

    if (theme.isNight) {
      for (const { char, phase, x, y } of stars) {
        if (isBehindText(x * cols, y * rows)) continue
        const twinkle = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 + phase))
        view.put(x * cols, y * rows, char, mix(theme.light, theme.bg, twinkle))
      }
      drawShootingStar(view, time, width, height)
    }
    drawDisc(view, disc, time)
    for (const { speed, sprite, x, y } of clouds) {
      const col = ((x * (cols + 30) + time * speed) % (cols + 30)) - 15
      const row = (y * height) / CELL.height
      if (sprite.some((line, index) => isBehindText(col, row + index) || isBehindText(col + line.length, row + index)))
        continue
      view.print(
        col,
        row,
        sprite.map((line) => line.replaceAll('_', '\u00a0')),
        theme.line,
      )
      view.print(col, row, sprite, theme.line)
    }

    state.flame = Math.max(0, state.flame - delta * 0.55)
    state.lift += (state.flame * 46 - state.lift) * delta * 1.4
    state.wave = Math.max(0, state.wave - delta)
    state.clicks = Math.max(0, state.clicks - delta * 0.6)
    spin.step(delta)
    const pulse = Math.max(0, Math.sin(time * 0.55) - 0.82) * 4

    let away = 0
    if (state.escape >= 0) {
      state.escape += delta
      const travel = height * 1.5
      if (state.escape < 4) away = (state.escape / 4) ** 2 * travel
      else if (state.escape < 9) away = (1 - (state.escape - 4) / 5) ** 2 * (isWide ? -travel : travel)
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

    pose = {
      flame: Math.min(1, Math.max(state.flame, pulse, spin.thrill, state.escape >= 0 && state.escape < 4 ? 1 : 0)),
      radius,
      sway: Math.sin(time * 0.5) * 0.045 + state.pointer * 0.07 + spin.pull * 0.16,
      turn: spin.turn,
      wave: spin.thrill > 0.1 || (state.wave > 0 && Math.floor(time * 3) % 2 === 0),
      x: (isWide ? width * 0.745 : width * 0.5) + Math.sin(time * 0.31) * 9 + spin.offset,
      y:
        Math.max(isWide ? height * 0.38 : 0, HEADER + GAP + radius) +
        Math.sin(time * 0.62) * 8 -
        state.lift -
        away -
        spin.thrill * 10,
    }
    if (!isAway) drawBalloon(view, pose)

    if (!isAway && spin.thrill > 0 && sparks.length < MAX_SPARKS && Math.random() < delta * (20 + spin.thrill * 60)) {
      const angle = (Math.random() - 0.5) * 2.4
      sparks.push({
        age: 0,
        color: Math.floor(Math.random() * 3),
        life: 0.7 + Math.random() * 0.7,
        speedX: -Math.sign(spin.speed) * (90 + spin.thrill * 220) * (0.5 + Math.random() * 0.5),
        speedY: -30 - Math.random() * 90,
        x: pose.x - Math.sign(spin.speed) * radius * Math.cos(angle),
        y: pose.y + radius * Math.sin(angle) * 0.7,
      })
    }
    sparks = sparks.filter((spark) => spark.age < spark.life)
    for (const spark of sparks) {
      spark.age += delta
      spark.speedY += 130 * delta
      spark.x += spark.speedX * delta
      spark.y += spark.speedY * delta
      const [col, row] = [spark.x / CELL.width, spark.y / CELL.height]
      if (isBehindText(col, row)) continue
      const age = spark.age / spark.life
      const color = theme.stripes[[0, 1, 4][spark.color]!]!
      view.put(col, row, age < 0.35 ? '*' : age < 0.7 ? '+' : '.', mix(color, theme.bg, 1.2 - age))
    }
    view.isLively = spin.isLively || sparks.length > 0
  })

  const balloon = hero.querySelector<HTMLElement>('[data-balloon]')!
  const isOnDisc = (event: MouseEvent) => {
    const { left, top } = canvas.getBoundingClientRect()
    return Math.hypot(event.clientX - left - disc.x, event.clientY - top - disc.y) < disc.radius * 1.15
  }
  let startX = 0
  let isDragged = false
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'touch') {
      state.pointer = (event.clientX / window.innerWidth) * 2 - 1
      const cursor = isOnDisc(event) && !spin.isHeld ? 'pointer' : ''
      hero.style.cursor = cursor
      balloon.style.cursor = cursor
    }
    if (!spin.isHeld) return
    if (Math.abs(event.clientX - startX) > DRAG_START) isDragged = true
    spin.move(event.clientX, event.timeStamp, pose.radius)
    if (screen.isStill) screen.render()
  })
  hero.addEventListener('click', (event) => {
    if (!isDragged && isOnDisc(event)) document.querySelector<HTMLButtonElement>('[data-theme-toggle]')?.click()
  })
  balloon.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return
    isDragged = false
    startX = event.clientX
    balloon.setPointerCapture(event.pointerId)
    spin.grab(event.clientX, event.timeStamp)
  })
  balloon.addEventListener('pointerup', ({ timeStamp }) => {
    spin.release(timeStamp, pose.radius)
    if (screen.isStill || spin.streak < GAME_SPINS - 1) return
    const stage = import('../games/stage.ts')
    stage.catch(() => {})
    if (spin.streak < GAME_SPINS) return
    spin.streak = 0
    state.flame = 1
    setTimeout(() => void stage.then(({ openGame }) => openGame(createLaunchPad())).catch(() => {}), GAME_MS)
  })
  balloon.addEventListener('pointercancel', () => spin.cancel())
  const createLaunchPad = () => ({
    getPose: () => {
      const { left, top } = canvas.getBoundingClientRect()
      return { ...pose, x: pose.x + left, y: pose.y + top }
    },
    getSpeed: () => spin.speed,
    getTop: () => canvas.getBoundingClientRect().top,
    land: (turn: number, speed: number) => {
      isAway = false
      spin.turn = turn
      spin.speed = speed
      screen.render()
    },
    lift: () => {
      isAway = true
      screen.render()
    },
    rest: () => {
      spin.cancel()
      spin.speed = Math.sign(spin.speed) * 0.7
      Object.assign(state, { flame: 0, wave: 0 })
      screen.render()
    },
  })
  const breakStreak = ({ target, type }: Event) => {
    if (type !== 'pointerdown' || target !== balloon) spin.streak = 0
  }
  for (const type of ['keydown', 'pointerdown', 'scroll'])
    window.addEventListener(type, breakStreak, { capture: true, passive: true })
  balloon.addEventListener('click', (event) => {
    if (isDragged || isOnDisc(event)) return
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
    void fade(() => window.scrollTo(0, 0))
  })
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
      const level = isNight ? 0.55 + x * 0.45 : 1 - distance * 0.5
      const char = '-+*o%#@'[Math.min(6, Math.floor(level * 7))]!
      view.put(centerCol + col, centerRow + row, char, mix(isNight ? light : stripes[1]!, bg, 0.5 + level * 0.5))
    }
  }
  if (isNight) return
  for (let ray = 0; ray < 12; ray++) {
    const angle = (ray / 12) * Math.PI * 2 + time * 0.08
    for (const reach of [1.35, 1.6]) {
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

interface Spark {
  age: number
  color: number
  life: number
  speedX: number
  speedY: number
  x: number
  y: number
}
