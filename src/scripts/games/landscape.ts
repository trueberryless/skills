import type { Pen } from './game.ts'

const BALLOON = ['.-.', '( )', " ' "]
const CLOUDS = [
  ['(            )', " `-.(    ).-' ", "     `--'     "],
  ['(        )', " `-.__.-' "],
  ['(                )', " `-.(  ).-(  )-' ", "    `-'   `-'   "],
]
const MOON = [' .-. ', '(  (  ', " `-' "]
const SUN = [' \\ | / ', '-- O --', ' / | \\ ']
const VILLAGE = [
  ['   *   ', '  /_\\  ', ' /_ _\\ ', '/_ _ _\\', '  |_|  '],
  ['     ||_ ', '  ___||_\\ ', ' /______\\', ' | [] []|', ' |__[]__|'],
  [' ,@@, ', '@@@@@@', "'@||@'", '  ||  '],
  ['    +    ', '   /_\\   ', '   | |___ ', ' __|o|   \\', '|  | |[]_|'],
]
const WINDMILL = [
  ['  \\ /  ', '   X   ', '  /|\\  ', '  | |  ', ' /___\\ '],
  ['   |   ', ' --+-- ', '   |   ', '  | |  ', ' /___\\ '],
]

export function drawLandscape({ cols, mix, print, rows, theme }: Pen, distance: number, time: number): void {
  const ground = rows - 1
  const soften = (color: string, amount: number) => mix(color, amount * (theme.isNight ? 1.4 : 1))
  print(
    cols * 0.76,
    rows * 0.16,
    theme.isNight ? MOON : SUN,
    soften(theme.isNight ? theme.light : theme.stripes[1]!, 0.45),
  )

  const steepness = Math.min(1, rows / 40)
  const getRidge = (x: number) => Math.round((7 + Math.sin(x * 0.11) * 3 + Math.sin(x * 0.27 + 1) * 1.4) * steepness)
  const far = Math.floor(distance * 0.1)
  for (let col = 0; col < cols; col++) {
    const [height, next] = [getRidge(col + far), getRidge(col + far + 1)]
    const char = next > height ? '/' : next < height ? '\\' : '_'
    print(col, ground - Math.max(height, next), [char], soften(theme.line, 0.38))
  }

  repeat(cols, distance * 0.16, 47, (col, index) => {
    const row = rows * (0.2 + pick(index, 5) * 0.08) + Math.sin(time * 0.7 + index)
    print(col, row, BALLOON, soften(theme.stripes[[0, 4, 1][pick(index, 3)]!]!, 0.4))
  })
  repeat(cols, distance * 0.3, 21, (col, index) => {
    const isWindmill = pick(index, 6) === 5
    const lines = isWindmill ? WINDMILL[Math.floor(time * 3) % 2]! : VILLAGE[pick(index, 4)]!
    print(col + pick(index, 7), ground - lines.length, lines, soften(pick(index, 2) ? theme.leaf : theme.line, 0.42))
  })
  repeat(cols, distance * 0.45, 19, (col, index) =>
    print(col + pick(index, 6), 0, CLOUDS[pick(index, 3)]!, soften(theme.line, 0.36)),
  )

  const near = Math.floor(distance)
  const grass = Array.from({ length: cols }, (_, col) => '____,___._"_'[pick(col + near, 12)]!).join('')
  print(0, ground, [grass], theme.isNight ? theme.grass : theme.leaf)
}

function pick(index: number, count: number): number {
  const mixed = Math.imul(index ^ 0x5b_d1e9, 0x27_d4eb2d)
  return ((mixed ^ (mixed >>> 15)) >>> 0) % count
}

function repeat(cols: number, offset: number, every: number, draw: (col: number, index: number) => void) {
  const first = Math.floor(offset / every) - 1
  for (let index = first; index * every - offset < cols; index++) draw(index * every - offset, index)
}
