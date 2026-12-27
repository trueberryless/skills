import { drawBalloon, MOUTH } from '../ascii/balloon.ts'
import type { Balloon } from '../ascii/balloon.ts'
import { CELL, Screen } from '../ascii/screen.ts'

const BASKET = 7 * CELL.height
const CALM = 0.7
const DURATIONS = { approach: 1.25, leave: 0.95, return: 0.95, rise: 0.6, sink: 0.7 }

export class Flight {
  readonly screen: Screen
  speed = CALM
  turn = 0
  #canvas: HTMLCanvasElement
  #done: (() => void) | undefined
  #last = 0
  #move: Move | undefined
  #pad: LaunchPad | undefined
  #progress = 0

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas
    this.screen = new Screen(canvas, (_view, time) => {
      const delta = Math.min(0.05, Math.max(0, time - this.#last))
      this.#last = time
      this.#draw(delta)
    })
    this.screen.isLively = true
  }

  /** Resolves when the balloon has arrived. */
  fly(move: Move, pad: LaunchPad): Promise<void> {
    this.#done?.()
    if (this.screen.isStill) return Promise.resolve()
    this.#move = move
    this.#pad = pad
    this.#progress = 0
    if (move === 'return') pad.rest()
    this.screen.wake()
    return new Promise((resolve) => {
      this.#done = resolve
    })
  }

  stop() {
    this.#move = undefined
    this.#done?.()
    this.#done = undefined
    this.screen.render()
  }

  #draw(delta: number) {
    const [move, pad] = [this.#move, this.#pad]
    if (!move || !pad) return
    const progress = Math.min(1, this.#progress)
    this.#progress += delta / DURATIONS[move]
    const home = pad.getPose()
    if (move === 'approach' && progress === 0) {
      this.speed = pad.getSpeed()
      this.turn = home.turn
      pad.lift()
    }

    const isSmall = move === 'approach' || move === 'return'
    const closeness = !isSmall ? 1 : (move === 'approach' ? progress : 1 - progress) ** 2.4
    const calm = Math.sign(this.speed) * CALM
    if (move === 'approach') this.speed = calm + (pad.getSpeed() - calm) * (1 - progress) ** 1.5
    this.turn += this.speed * delta

    const [width, height] = [window.innerWidth, window.innerHeight]
    const near = { radius: Math.hypot(width, height) * 0.66, x: width / 2, y: height / 2 }
    const over = -(near.radius * MOUTH + BASKET)
    const under = height + near.radius * 1.05
    const pose = isSmall ? approach(home, near, closeness) : { ...home, ...near, sway: 0 }
    if (move === 'leave') pose.y = near.y + (over - near.y) * progress ** 2
    if (move === 'sink') pose.y = near.y + (over - near.y) * (1 - progress) ** 2
    if (move === 'rise') pose.y = near.y + (under - near.y) * (1 - progress) ** 2

    const isNear = closeness > 0.05
    drawBalloon(this.screen, {
      ...pose,
      fill: Math.min(1, closeness * 14),
      flame: isNear ? 1 : home.flame,
      turn: this.turn,
      wave: isNear || home.wave,
      y: pose.y - this.#align(pad),
    })
    if (progress < 1) return
    const done = this.#done
    this.#done = undefined
    done?.()
  }

  /** Puts the characters on the same rows as those of the page and returns where the canvas starts. */
  #align(pad: LaunchPad): number {
    const shift = ((pad.getTop() % CELL.height) + CELL.height) % CELL.height
    this.#canvas.style.translate = `0 ${shift}px`
    return shift - CELL.height
  }
}

function approach(from: Balloon, to: Place, closeness: number): Balloon {
  const radius = from.radius * (to.radius / from.radius) ** closeness
  const share = (radius - from.radius) / (to.radius - from.radius)
  return {
    ...from,
    radius,
    sway: from.sway * (1 - share),
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
  }
}

export interface LaunchPad {
  getPose: () => Balloon
  getSpeed: () => number
  /** Where the balloon's canvas starts on the screen. */
  getTop: () => number
  /** Puts the balloon back on the page. */
  land: (turn: number, speed: number) => void
  /** Takes the balloon off the page. */
  lift: () => void
  /** Calms the balloon down before it comes back. */
  rest: () => void
}

type Move = 'approach' | 'leave' | 'return' | 'rise' | 'sink'

interface Place {
  radius: number
  x: number
  y: number
}
