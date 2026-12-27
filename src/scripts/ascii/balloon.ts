import { CELL } from './screen.ts'
import type { Screen } from './screen.ts'

const BASKET = [
  '\\    \u00a0 \u00a0    /',
  ' \\\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0/ ',
  '  |\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0|  ',
  '  |\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0|  ',
  '  [#=#=#=#]  ',
  "  '=#=#=#='  ",
]
const GORES = 12
const DAY_SHADOW = '#17324f'
const LIGHT = [-0.52, -0.58, 0.63] as const
export const MOUTH = 1.42
const RAMP = '.:-=+*o%#@'
const SHADES = 8

export function drawBalloon(screen: Screen, { fill = 0, flame, radius, sway, turn, wave, x, y }: Balloon) {
  const { bg, isNight, light, stripes, text } = screen.theme
  const [cos, sin] = [Math.cos(sway), Math.sin(sway)]
  const reach = Math.ceil((radius * 1.05) / CELL.width)
  screen.fill = fill
  const [centerCol, centerRow] = [x / CELL.width, y / CELL.height]

  const rows = [
    Math.max(0, Math.floor(centerRow - (radius * 1.2) / CELL.height)),
    Math.min(screen.rows, centerRow + (radius * 1.7) / CELL.height),
  ] as const
  const cols = [Math.max(0, Math.floor(centerCol - reach)), Math.min(screen.cols, centerCol + reach)] as const
  for (let row = rows[0]; row <= rows[1]; row++) {
    for (let col = cols[0]; col <= cols[1]; col++) {
      const [dx, dy] = [((col - centerCol) * CELL.width) / radius, ((row - centerRow) * CELL.height) / radius]
      const [px, py] = [dx * cos + dy * sin, dy * cos - dx * sin]
      const width = getWidth(py)
      if (Math.abs(px) >= width) continue

      const depth = Math.sqrt(width * width - px * px)
      const slope = (getWidth(py + 0.01) - getWidth(py - 0.01)) / 0.02
      const length = Math.hypot(1, slope)
      const shade = ((px / width) * LIGHT[0] + (depth / width) * LIGHT[2] - slope * LIGHT[1]) / length
      const angle = wrap(((Math.atan2(px, depth) + turn) / (Math.PI * 2)) * GORES)
      const glow = isNight ? (0.18 + flame * 0.5) * Math.max(0, 1 - Math.hypot(px, (py - 1.1) * 0.8)) : 0
      const edge = Math.min(angle % 1, 1 - (angle % 1))
      const level = Math.min(1, Math.max(0.06, 0.2 + Math.max(0, shade) * 0.86 + glow - (edge < 0.07 ? 0.16 : 0)))

      const color = getStripe(angle, py, stripes)
      const step = Math.ceil(level * SHADES)
      const density = isNight ? level : 0.45 + level * 0.55
      const char = RAMP[Math.min(RAMP.length - 1, Math.floor(density * RAMP.length))]!
      screen.put(
        col,
        row,
        char,
        isNight ? mix(color, bg, 0.22 + (step / SHADES) * 0.78) : mix(color, DAY_SHADOW, 0.5 + (step / SHADES) * 0.5),
        fill > 0 ? mix(color, bg, isNight ? 0.3 : 0.4) : undefined,
      )
    }
  }

  const bottom = [
    centerCol - (sin * radius * MOUTH) / CELL.width,
    centerRow + (cos * radius * MOUTH) / CELL.height,
  ] as const
  const [left, top] = [Math.round(bottom[0]) - 6, Math.round(bottom[1])]
  screen.print(left, top, BASKET, text)
  const flicker = flame > 0.05 ? [flame > 0.6 ? '(|)' : ' | ', '(#)'] : ['   ', ' - ']
  screen.print(left + 5, top, flicker, flame > 0.05 ? stripes[1]! : text)
  screen.print(left + 4, top + 2, wave ? ['\\o o/', ' |_| '] : ['o   o', '|\\_/|'], isNight ? light : text)
}

export function mix(color: string, base: string, amount: number): string {
  const key = `${color}${base}${Math.round(amount * 32)}`
  const known = mixed.get(key)
  if (known) return known
  const [a, b] = [parseColor(color), parseColor(base)]
  const value = `rgb(${a.map((channel, index) => Math.round(channel * amount + b[index]! * (1 - amount))).join(' ')})`
  mixed.set(key, value)
  return value
}

const mixed = new Map<string, string>()

function getStripe(angle: number, y: number, stripes: string[]): string {
  const zigzag = Math.abs((angle % 1) - 0.5) * 0.34
  if (Math.abs(y + 0.06 - zigzag) < 0.1) return stripes[3]!
  if (y < -0.93) return stripes[3]!
  const index = Math.floor(angle)
  return stripes[index % 2 === 0 ? 2 : [0, 1, 4][((index - 1) / 2) % 3]!]!
}

function getWidth(y: number): number {
  if (y < -1 || y > MOUTH) return 0
  if (y < 0) return Math.sqrt(1 - y * y)
  return 0.2 + 0.8 * (1 - (y / MOUTH) ** 1.9) ** 0.92
}

function wrap(angle: number): number {
  return ((angle % GORES) + GORES) % GORES
}

function parseColor(color: string): number[] {
  const hex = color.length === 4 ? color.slice(1).replaceAll(/./g, '$&$&') : color.slice(1)
  return [0, 2, 4].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))
}

export interface Balloon {
  /** How solid the envelope is, from 0 to 1. */
  fill?: number
  /** From 0 to 1. */
  flame: number
  radius: number
  sway: number
  turn: number
  wave: boolean
  x: number
  y: number
}
