import { mix } from '../ascii/balloon.ts'
import { createRandom } from '../ascii/random.ts'
import { CELL, Screen, spotlight } from '../ascii/screen.ts'
import { readValue, writeValue } from '../storage.ts'
import { Controls } from './controls.ts'
import { Flight } from './flight.ts'
import type { LaunchPad } from './flight.ts'
import { getSize } from './game.ts'
import type { Game, Round } from './game.ts'
import { pickGame } from './pool.ts'

const CLOUDS = [
  ['     .--.       ', '  .-(    ).--.  ', ' (____________) '],
  ['  .--.  ', '(______)'],
  ['   .---.    ', ' .(     ).  ', '(_________) '],
]
const FRAME = 1 / 60
const OVER_MS = 700
const STRETCH = 0.15

let stage: ReturnType<typeof createStage> | undefined

export function openGame(pad: LaunchPad): void {
  stage ??= createStage()
  stage.open(pad)
}

function createStage() {
  const dialog = document.createElement('dialog')
  dialog.className = 'game'
  dialog.tabIndex = -1
  dialog.setAttribute('aria-labelledby', 'game-title')
  dialog.innerHTML = `
    <canvas aria-hidden="true" class="game-field"></canvas>
    <div class="game-bar mono">
      <p><span class="sr-only">Score:</span> <strong data-score>0</strong></p>
      <p class="game-hearts" data-hearts></p>
      <p data-best></p>
      <button aria-label="Back to the website" class="icon-button" data-leave type="button">
        <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" stroke-linecap="round" stroke-width="2" viewBox="0 0 24 24" width="20"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
    </div>
    <div class="game-panel">
      <p class="mono" data-note></p>
      <h2 id="game-title"></h2>
      <p data-hint></p>
      <div class="actions">
        <button class="button main" data-play type="button"></button>
        <button class="button" data-other type="button">Another game</button>
      </div>
    </div>
    <canvas aria-hidden="true" class="game-flight"></canvas>
    <p class="sr-only" data-status role="status"></p>`
  document.body.append(dialog)

  const get = <T extends HTMLElement>(name: string) => dialog.querySelector<T>(`[data-${name}]`)!
  const canvas = dialog.querySelector<HTMLCanvasElement>('.game-field')!
  const panel = dialog.querySelector<HTMLElement>('.game-panel')!
  const [best, hearts, hint, note, score] = [get('best'), get('hearts'), get('hint'), get('note'), get('score')]
  const [playButton, status, title] = [get('play'), get('status'), dialog.querySelector('h2')!]
  const controls = new Controls(canvas)
  const flight = new Flight(dialog.querySelector<HTMLCanvasElement>('.game-flight')!)
  let endedAt = 0
  let field = getSize(0, 0, CELL)
  let isFlying = false
  let pad: LaunchPad | undefined
  let waiting: (() => Promise<void>) | undefined
  let game: Game | undefined
  let last = 0
  let mode: 'over' | 'paused' | 'playing' | 'ready' = 'ready'
  let round: Round | undefined

  const getSpace = () => getSize(window.innerWidth, window.innerHeight, CELL)
  const getBest = () => Number(readValue(`best-${game!.id}`) ?? 0)
  const showBest = () => {
    best.textContent = getBest() > 0 ? `best ${getBest()}` : ''
  }

  const screen = new Screen(canvas, (view, time) => {
    const delta = Math.min(0.1, Math.max(0, time - last))
    last = time
    if (!round || !game) return
    if (mode === 'playing') play(delta)

    const { theme } = view
    const soften = (color: string, amount: number) => mix(color, theme.bg, Math.max(0, Math.min(1, amount)))
    for (let index = 0; index < Math.ceil(view.cols / 30); index++) {
      const sprite = CLOUDS[index % 3]!
      const col = ((index * 37 + time * (0.8 + (index % 3) * 0.4)) % (view.cols + 20)) - 18
      view.print(col, 5 + ((index * 17) % (view.rows - 12)), sprite, soften(theme.line, theme.isNight ? 0.22 : 0.18))
    }
    round.draw({
      ...field,
      mix: soften,
      print: (col, row, lines, color) => view.print(Math.round(col), Math.round(row), lines, color),
      theme,
    })
  })
  screen.isLively = true

  function play(delta: number) {
    const input = controls.take()
    for (let rest = delta; rest > 0 && !round!.isOver; rest -= FRAME) {
      round!.step(Math.min(rest, FRAME), input)
      input.presses = []
    }
    score.textContent = String(round!.score)
    hearts.textContent = '<3 '.repeat(Math.max(0, round!.hearts ?? 0)).trim()
    if (round!.isOver) finish()
  }

  function show(name: string, action: string, text: string) {
    dialog.dataset.mode = mode
    note.textContent = name
    playButton.textContent = action
    hint.textContent = text
    panel.hidden = false
    playButton.focus({ preventScroll: true })
  }

  function prepare() {
    if (!game) return
    field = getSpace()
    screen.setGrid(field)
    controls.cols = field.cols
    controls.mode = game.touchMode
    controls.reset()
    round = game.start(field, createRandom(Math.floor(Math.random() * 2 ** 32)))
    mode = 'ready'
    title.textContent = game.title
    score.textContent = '0'
    hearts.textContent = ''
    showBest()
    const hasTouch = window.matchMedia('(pointer: coarse)').matches
    show('You found a secret game', 'Play', hasTouch ? game.touch : game.keys)
    screen.render()
  }

  function begin() {
    if (mode === 'over') prepare()
    mode = 'playing'
    dialog.dataset.mode = mode
    panel.hidden = true
    controls.reset()
    dialog.focus({ preventScroll: true })
    screen.wake()
  }

  function pause() {
    if (mode !== 'playing') return
    mode = 'paused'
    controls.reset()
    show('Paused', 'Continue', 'Take your time.')
  }

  function finish() {
    mode = 'over'
    endedAt = performance.now()
    const before = getBest()
    const points = round!.score
    const isRecord = points > before
    if (isRecord) writeValue(`best-${game!.id}`, String(points))
    showBest()
    const text = isRecord ? `${points} points. That's your new best!` : `${points} points. Your best is ${before}.`
    status.textContent = text
    setTimeout(() => {
      if (mode === 'over' && dialog.open && !isFlying) show('What a flight', 'Play again', text)
    }, OVER_MS)
  }

  function pick() {
    game = pickGame(getSpace(), game?.id ?? readValue('last-game'))
    if (game) writeValue('last-game', game.id)
    prepare()
  }

  const fly = (...moves: Parameters<Flight['fly']>[0][]) =>
    moves.reduce((before, move) => before.then(() => flight.fly(move, pad!)), Promise.resolve())

  /** Runs one flight after the other, so nothing people press on the way gets lost. */
  async function travel(trip: () => Promise<void>) {
    if (isFlying) {
      waiting = trip
      return
    }
    isFlying = true
    await trip()
    isFlying = false
    const following = waiting
    waiting = undefined
    if (following && dialog.open) await travel(following)
  }

  async function reveal() {
    pick()
    await fly('leave')
    flight.stop()
  }

  async function arrive() {
    dialog.showModal()
    dialog.focus({ preventScroll: true })
    await fly('approach')
    if (!dialog.open) return
    spotlight(screen, flight.screen)
    dialog.dataset.scene = 'game'
    await reveal()
  }

  async function change() {
    await fly('rise')
    if (dialog.open) await reveal()
  }

  async function leave() {
    if (mode === 'playing') mode = 'paused'
    await fly('sink')
    if (!dialog.open) return
    delete dialog.dataset.scene
    round = undefined
    screen.render()
    spotlight()
    await fly('return')
    dialog.close()
  }

  playButton.addEventListener('click', begin)
  get('other').addEventListener('click', () => void travel(change))
  get('leave').addEventListener('click', () => void travel(leave))
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    void travel(leave)
  })
  dialog.addEventListener('close', () => {
    mode = 'ready'
    round = undefined
    waiting = undefined
    delete dialog.dataset.scene
    panel.hidden = true
    pad?.land(flight.turn, flight.speed)
    flight.stop()
    spotlight()
  })
  dialog.addEventListener('wheel', (event) => event.preventDefault(), { passive: false })
  canvas.addEventListener('pointerdown', () => {
    if (mode === 'ready' || mode === 'paused') begin()
    else if (mode === 'over' && performance.now() - endedAt > OVER_MS) begin()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('blur', pause)
  window.addEventListener('resize', () => {
    if (!dialog.open || !round || !game) return
    const space = getSpace()
    const stretch = Math.max(Math.abs(space.cols / field.cols - 1), Math.abs(space.rows / field.rows - 1))
    if (stretch < STRETCH && mode !== 'ready') return
    if (game.fits(space)) prepare()
    else pick()
  })
  window.addEventListener('keydown', (event) => {
    if (!dialog.open || event.altKey || event.ctrlKey || event.metaKey) return
    if ((event.target as Element).closest?.('button')) return
    if (mode === 'playing' && controls.keyDown(event)) event.preventDefault()
    else if (event.key.startsWith('Arrow') || event.key === ' ') event.preventDefault()
  })
  window.addEventListener('keyup', (event) => controls.keyUp(event))

  return {
    open(next: LaunchPad) {
      if (dialog.open || isFlying || !pickGame(getSpace(), null)) return
      pad = next
      void travel(arrive)
    },
  }
}
