import type { Game, Input, Press } from './game.ts'

const KEYS: Record<string, Press> = {
  ' ': 'act',
  a: 'left',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  arrowup: 'up',
  d: 'right',
  enter: 'act',
  s: 'down',
  w: 'up',
}
const STEP = 24
const SWIPE = 28
const TAP = 10
const THROW = 0.6

export class Controls {
  cols = 0
  mode: Game['touchMode'] = 'tap'
  #aim: number | undefined
  #finger: { hasMoved: boolean; startY: number; time: number; x: number; y: number } | undefined
  #held = new Set<Press>()
  #presses: Press[] = []

  constructor(canvas: HTMLCanvasElement) {
    canvas.addEventListener('pointerdown', (event) => this.#press(event))
    canvas.addEventListener('pointermove', (event) => this.#move(event))
    canvas.addEventListener('pointerup', (event) => this.#release(event))
    canvas.addEventListener('pointercancel', () => {
      this.#finger = undefined
    })
  }

  keyDown({ key }: KeyboardEvent): boolean {
    const press = KEYS[key.toLowerCase()]
    if (!press) return false
    if (press === 'left' || press === 'right') this.#aim = undefined
    this.#held.add(press)
    this.#presses.push(press)
    return true
  }

  keyUp({ key }: KeyboardEvent) {
    const press = KEYS[key.toLowerCase()]
    if (press) this.#held.delete(press)
  }

  reset() {
    this.#aim = undefined
    this.#finger = undefined
    this.#held.clear()
    this.#presses = []
  }

  take(): Input {
    const presses = this.#presses
    this.#presses = []
    return {
      aim: this.#aim === undefined ? undefined : (this.#aim / window.innerWidth) * this.cols,
      dx: Number(this.#held.has('right')) - Number(this.#held.has('left')),
      isUp: this.#held.has('up'),
      presses,
    }
  }

  #move({ clientX, clientY, pointerType }: PointerEvent) {
    if (this.mode === 'aim' && (this.#finger || pointerType === 'mouse')) this.#aim = clientX
    const finger = this.#finger
    if (!finger) return
    const [dx, dy] = [clientX - finger.x, clientY - finger.y]
    if (Math.hypot(dx, dy) > TAP) finger.hasMoved = true
    if (this.mode === 'step') {
      const steps = Math.trunc(dx / STEP)
      for (let step = 0; step < Math.abs(steps); step++) this.#presses.push(steps > 0 ? 'right' : 'left')
      finger.x += steps * STEP
    }
    if (this.mode === 'swipe' && Math.max(Math.abs(dx), Math.abs(dy)) > SWIPE) {
      if (Math.abs(dx) > Math.abs(dy)) this.#presses.push(dx > 0 ? 'right' : 'left')
      else this.#presses.push(dy > 0 ? 'down' : 'up')
      Object.assign(finger, { x: clientX, y: clientY })
    }
  }

  #press({ clientX, clientY, currentTarget, isPrimary, pointerId, timeStamp }: PointerEvent) {
    if (!isPrimary) return
    ;(currentTarget as HTMLCanvasElement).setPointerCapture(pointerId)
    this.#finger = { hasMoved: false, startY: clientY, time: timeStamp, x: clientX, y: clientY }
    if (this.mode === 'aim') this.#aim = clientX
    if (this.mode === 'tap') this.#presses.push('act')
  }

  #release({ clientY, timeStamp }: PointerEvent) {
    const finger = this.#finger
    this.#finger = undefined
    if (!finger || this.mode !== 'step') return
    const lift = (finger.startY - clientY) / Math.max(1, timeStamp - finger.time)
    if (!finger.hasMoved) this.#presses.push('act')
    else if (lift > THROW && finger.startY - clientY > SWIPE * 2) this.#presses.push('drop')
  }
}
