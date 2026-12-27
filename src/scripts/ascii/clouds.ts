import { mix } from './balloon.ts'
import { CELL } from './screen.ts'
import type { Screen } from './screen.ts'

const RAMP = '.:-=+*o%#@'
const SHADOW = '#9cc3e6'
const SIZE = { height: 120, width: 270 }

export function drawClouds(screen: Screen, time: number, getThreshold: (x: number, y: number) => number) {
  for (let row = 0; row < screen.rows; row++) {
    for (let col = 0; col < screen.cols; col++) {
      const [x, y] = [col * CELL.width, row * CELL.height]
      const [u, v] = [x / SIZE.width + time * 0.022, y / SIZE.height]
      const amount = getNoise(u, v)
      const depth = (amount - getThreshold(x, y)) * 4.2
      if (depth <= 0) continue
      const light = 0.62 + (amount - getNoise(u - 0.09, v - 0.24)) * 2.6
      const char = RAMP[Math.min(RAMP.length - 1, Math.floor(depth * RAMP.length))]!
      screen.put(col, row, char, mix('#ffffff', SHADOW, Math.min(1, Math.max(0, light))))
    }
  }
}

function getNoise(x: number, y: number): number {
  return getValue(x, y) * 0.56 + getValue(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + getValue(x * 4.3 + 1, y * 4.3 + 9) * 0.15
}

function getValue(x: number, y: number): number {
  const [left, top] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [smooth(x - left), smooth(y - top)]
  const upper = hash(left, top) * (1 - u) + hash(left + 1, top) * u
  const lower = hash(left, top + 1) * (1 - u) + hash(left + 1, top + 1) * u
  return upper * (1 - v) + lower * v
}

function hash(x: number, y: number): number {
  let value = Math.imul(x, 374_761_393) + Math.imul(y, 668_265_263)
  value = Math.imul(value ^ (value >>> 13), 1_274_126_177)
  return ((value ^ (value >>> 16)) >>> 0) / 4_294_967_296
}

function smooth(value: number): number {
  return value * value * (3 - 2 * value)
}
