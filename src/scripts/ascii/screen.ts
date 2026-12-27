export const CELL = { height: 16, width: 9 }

const FONT = '500 14px "Geist Mono Variable", ui-monospace, Menlo, monospace'
const FRAME_MS = 28
const LIVELY_FRAME_MS = 12

const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)')
const screens = new Set<Screen>()
let stars: readonly Screen[] = []

export class Screen {
  cols = 0
  /** How solid the color behind the characters is, from 0 to 1. */
  fill = 1
  isLively = false
  rows = 0
  theme: Theme = readTheme()
  #backs: (string | undefined)[] = []
  #cells: (string | undefined)[] = []
  #colors: string[] = []
  #context: CanvasRenderingContext2D
  #draw: Draw
  #isVisible = false
  #last = 0
  #grid: { cols: number; rows: number } | undefined
  #shown: string[] = []
  #time = 0

  constructor(
    readonly canvas: HTMLCanvasElement,
    draw: Draw,
  ) {
    this.#context = canvas.getContext('2d')!
    this.#draw = draw
    screens.add(this)
    new ResizeObserver(() => this.#resize()).observe(canvas)
    new IntersectionObserver(([entry]) => {
      this.#isVisible = Boolean(entry?.isIntersecting)
      if (this.#isVisible) this.#request()
    }).observe(canvas)
    new MutationObserver(() => {
      this.theme = readTheme()
      this.render()
    }).observe(document.documentElement, { attributeFilter: ['data-theme'] })
    void document.fonts.load(FONT).then(() => {
      this.#shown = []
      this.render()
    })
  }

  get isStill() {
    return isCalm.matches
  }

  put(col: number, row: number, char: string, color: string, back?: string) {
    const [x, y] = [Math.round(col), Math.round(row)]
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows || char === ' ') return
    const index = y * this.cols + x
    this.#cells[index] = char === '\u00a0' ? undefined : char
    this.#colors[index] = color
    if (back) this.#backs[index] = back
  }

  print(
    col: number,
    row: number,
    lines: readonly string[],
    color: string | ((char: string, x: number, y: number) => string),
  ) {
    for (const [y, line] of lines.entries()) {
      for (const [x, char] of [...line].entries()) {
        this.put(col + x, row + y, char, typeof color === 'string' ? color : color(char, x, y))
      }
    }
  }

  at(event: MouseEvent): { col: number; row: number } {
    const { left, top } = this.canvas.getBoundingClientRect()
    return { col: (event.clientX - left) / CELL.width, row: (event.clientY - top) / CELL.height }
  }

  render() {
    if (this.cols === 0) return
    const { canvas } = this
    this.#backs = Array.from({ length: this.cols * this.rows })
    this.#cells = Array.from({ length: this.cols * this.rows })
    this.#draw(this, this.#time)
    const next = this.#cells.map((char, index) =>
      char ? `${char}${this.#colors[index]}${this.#backs[index] ? this.fill : ''}` : '',
    )
    if (next.length === this.#shown.length && next.every((cell, index) => cell === this.#shown[index])) return
    this.#shown = next
    this.#context.clearRect(0, 0, canvas.width, canvas.height)
    this.#drawBacks()
    for (const [index, char] of this.#cells.entries()) {
      if (!char) continue
      this.#context.fillStyle = this.#colors[index]!
      this.#context.fillText(char, (index % this.cols) * CELL.width, Math.floor(index / this.cols) * CELL.height)
    }
  }

  /** Stretches this many characters over the whole canvas. */
  setGrid(grid: { cols: number; rows: number }) {
    this.#grid = grid
    this.#resize()
  }

  wake() {
    this.#request()
  }

  #drawBacks() {
    this.#context.globalAlpha = this.fill
    for (let start = 0; start < this.#backs.length;) {
      const back = this.#backs[start]
      const [col, row] = [start % this.cols, Math.floor(start / this.cols)]
      let length = 1
      while (col + length < this.cols && this.#backs[start + length] === back) length++
      if (back) {
        this.#context.fillStyle = back
        this.#context.fillRect(col * CELL.width, row * CELL.height, length * CELL.width + 0.5, CELL.height + 0.5)
      }
      start += length
    }
    this.#context.globalAlpha = 1
  }

  #request() {
    if (this.#last) return
    this.#last = performance.now()
    requestAnimationFrame((now) => this.#tick(now))
  }

  #resize() {
    const { height, width } = this.canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio, 2)
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.cols = this.#grid?.cols ?? Math.ceil(width / CELL.width)
    this.rows = this.#grid?.rows ?? Math.ceil(height / CELL.height)
    const [stretchX, stretchY] = this.#grid
      ? [width / (this.cols * CELL.width), height / (this.rows * CELL.height)]
      : [1, 1]
    this.#context.setTransform(ratio * stretchX, 0, 0, ratio * stretchY, 0, 0)
    this.#context.font = FONT
    this.#context.textBaseline = 'top'
    this.#shown = []
    this.render()
  }

  #tick(now: number) {
    if (!this.#isVisible || this.isStill || document.hidden || (stars.length > 0 && !stars.includes(this))) {
      this.#last = 0
      return
    }
    requestAnimationFrame((next) => this.#tick(next))
    if (now - this.#last < (this.isLively ? LIVELY_FRAME_MS : FRAME_MS)) return
    this.#time += Math.min(now - this.#last, 100) / 1000
    this.#last = now
    this.render()
  }
}

/** Lets only these screens move, until it is called without any. */
export function spotlight(...chosen: Screen[]): void {
  stars = chosen
  wakeAll()
}

document.addEventListener('visibilitychange', wakeAll)
isCalm.addEventListener('change', wakeAll)

function wakeAll() {
  if (document.hidden) return
  for (const screen of screens) screen.wake()
}

function readTheme(): Theme {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string) => style.getPropertyValue(`--${name}`).trim()
  return {
    accent: read('accent'),
    bg: read('bg'),
    grass: read('ascii-grass'),
    isNight: document.documentElement.dataset.theme === 'dark',
    leaf: read('ascii-leaf'),
    light: read('ascii-light'),
    line: read('ascii-line'),
    stripes: ['1', '2', '3', '4', '5', '6'].map((index) => read(`stripe-${index}`)),
    text: read('text'),
  }
}

export type Draw = (screen: Screen, time: number) => void

export interface Theme {
  accent: string
  bg: string
  grass: string
  isNight: boolean
  leaf: string
  light: string
  line: string
  stripes: string[]
  text: string
}
