const DRIFT = 0.28
const FRICTION = 0.4
const MAX_SPEED = 14
const PULL = 16
const QUICK_MS = 300
const RECENT_MS = 90
const STREAK_MS = 2500
const STRONG = 8

export class Spin {
  /** From -1 to 1, how far the balloon is tugged to the side. */
  pull = 0
  /** In radians per second. Positive turns the front to the left. */
  speed = DRIFT
  /** How many strong spins in the same direction came right after each other. */
  streak = 0
  turn = 0.4
  #direction = 1
  #grab: { speed: number; time: number; x: number } | undefined
  #pullSpeed = 0
  #lastStrong = { direction: 0, time: 0 }
  #samples: { time: number; x: number }[] = []

  get isHeld() {
    return this.#grab !== undefined
  }

  get isLively() {
    return this.isHeld || Math.abs(this.speed) > 1 || Math.abs(this.pull) > 0.02
  }

  /** From 0 to 1. */
  get thrill() {
    return Math.min(1, Math.max(0, (Math.abs(this.speed) - 4) / (MAX_SPEED - 4)))
  }

  grab(x: number, time: number) {
    this.#grab = { speed: this.speed, time, x }
    this.#samples = [{ time, x }]
    this.speed = 0
  }

  move(x: number, time: number, radius: number) {
    if (!this.#grab) return
    this.turn -= (x - this.#samples.at(-1)!.x) / radius
    this.#samples.push({ time, x })
  }

  release(time: number, radius: number) {
    if (!this.#grab) return
    const { speed: before, time: start } = this.#grab
    const recent = this.#samples.filter((sample) => time - sample.time <= RECENT_MS)
    const [first, last] = [recent[0], recent.at(-1)]
    const thrown =
      first && last ? (((first.x - last.x) / Math.max(16, last.time - first.time)) * 1000) / radius || 0 : 0
    const isBoost = Math.abs(before) > 1 && Math.sign(thrown) === Math.sign(before) && time - start < QUICK_MS
    this.speed = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, thrown + (isBoost ? before * 0.7 : 0)))
    const direction = Math.sign(thrown)
    if (direction !== 0) this.#direction = direction
    const isNext = direction === this.#lastStrong.direction && time - this.#lastStrong.time < STREAK_MS
    this.streak = Math.abs(thrown) < STRONG ? 0 : isNext ? this.streak + 1 : 1
    this.#lastStrong = { direction, time }
    this.#grab = undefined
  }

  step(delta: number) {
    if (!this.#grab) {
      const drift = DRIFT * this.#direction
      this.speed = drift + (this.speed - drift) * Math.exp(-FRICTION * delta)
      this.turn += this.speed * delta
    }
    const tug = this.#grab ? Math.tanh((this.#samples.at(-1)!.x - this.#grab.x) / 160) : 0
    for (let left = delta; left > 0; left -= 0.01) {
      const time = Math.min(left, 0.01)
      this.#pullSpeed += ((tug - this.pull) * 90 - this.#pullSpeed * 5) * time
      this.pull += this.#pullSpeed * time
    }
  }

  cancel() {
    if (!this.#grab) return
    this.speed = this.#grab.speed
    this.#grab = undefined
  }

  get offset() {
    return this.pull * PULL
  }
}
