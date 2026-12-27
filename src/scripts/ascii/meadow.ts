import { mix } from './balloon.ts'
import { createRandom } from './random.ts'
import { CELL, Screen } from './screen.ts'

const HOUSE = [
  '             ||_    ',
  '   __________||_|_  ',
  '  /               \\ ',
  ' /_________________\\',
  '  |  __   ______  | ',
  '  | |  | |%%|%%%| | ',
  '  | |. | |%o|%%%| | ',
  '  |_|__|_|/|\\___|_| ',
]
const TREE = ['    ,@@,   ', '  ,@@@@@@, ', ' @@@@@@@@@ ', "  '@@|@@'  ", '     |     ', '    /|\\    ']
const PINE = ['    *    ', '   /_\\   ', '  /_ _\\  ', ' /_ _ _\\ ', '/_ _ _ _\\', '   |_|   ']
const FRIENDS = ['  o       o  ', ' /|_     _|\\ ', '_/ |_   _| \\_']
const FIRE = [
  [' ) ', '(%)', '/=\\'],
  [' ( ', '(%)', '/=\\'],
]
const CAT = {
  asleep: ['  /\\_/\\    ', ' ( -.- )__ ', '  \\_u_u___)~'],
  awake: ['  /\\_/\\    ', ' ( o.o )__ ', '  \\_u_u___)/'],
  happy: ['  /\\_/\\    ', ' ( ^.^ )__ ', '  \\_u_u___)/'],
}
const WINTER = new Set([11, 0, 1])

export function startMeadow(canvas: HTMLCanvasElement, cat: HTMLButtonElement) {
  const random = createRandom(21)
  const month = new Date().getMonth()
  const isWinter = WINTER.has(month)
  const grass = Array.from({ length: 400 }, () => random())
  const flakes = Array.from({ length: 70 }, () => ({ speed: 1.4 + random() * 1.6, x: random(), y: random() }))
  const flies = Array.from({ length: 9 }, () => ({ phase: random() * 9, x: random(), y: random() }))
  let happy = 0
  let isNear = false
  let last = 0

  const screen = new Screen(canvas, (view, time) => {
    const delta = Math.min(0.1, Math.max(0, time - last))
    last = time
    happy = Math.max(0, happy - delta)
    const { cols, rows, theme } = view
    const { grass: green, isNight, leaf, light, line, stripes, text } = theme
    const ground = rows - 3
    const isWide = cols > 84

    if (isNight) {
      for (const [index, value] of grass.slice(0, 60).entries()) {
        view.put(value * cols, grass[index + 60]! * (rows - 10), index % 7 === 0 ? '*' : '.', mix(light, theme.bg, 0.5))
      }
    }

    for (let col = 0; col < cols; col++) {
      const value = grass[col % grass.length]!
      view.put(col, ground, isWinter ? (value > 0.6 ? '~' : '_') : value > 0.75 ? ',' : '_', isWinter ? light : green)
      if (value > 0.55)
        view.put(
          col,
          ground + 1,
          isWinter ? '.' : value > 0.95 ? '*' : value > 0.8 ? 'v' : '.',
          !isWinter && value > 0.95 ? stripes[Math.floor(value * 997) % 5]! : mix(green, theme.bg, 0.6),
        )
      if (grass[(col + 97) % grass.length]! > 0.72) view.put(col, ground + 2, '.', mix(green, theme.bg, 0.4))
    }

    const house = isWide ? Math.round(cols * 0.16) : 0
    view.print(house, ground - 7, HOUSE, (char, x, y) => {
      if (char === '%') return isNight ? stripes[1]! : light
      if (y >= 6 && x >= 10 && x <= 12) return text
      return y < 4 && y > 0 && isWinter && x < 20 ? light : line
    })
    for (let puff = 0; puff < 3; puff++) {
      const age = (time * 0.35 + puff / 3) % 1
      view.put(
        house + 13.5 + Math.sin(age * 5 + puff) * 1.5 + age * 3,
        ground - 8 - age * 4,
        age > 0.6 ? '.' : 'o',
        mix(line, theme.bg, 1 - age * 0.7),
      )
    }

    const tree = isWide ? Math.round(cols * 0.34) : 22
    view.print(tree, ground - 5, isWinter ? PINE : TREE, (char, x, y) => {
      if (isWinter && (char === '_' || char === '*')) {
        const isOn = Math.floor(time * 1.5 + x + y) % 3 !== 0
        return char === '*' ? stripes[1]! : isOn ? stripes[(x + y * 2) % 5]! : mix(leaf, theme.bg, 0.5)
      }
      return char === '@' || isWinter ? leaf : line
    })
    if (isWide) view.print(cols * 0.88, ground - 5, isWinter ? PINE : TREE, mix(leaf, theme.bg, 0.7))

    if (isWide) {
      const friends = Math.round(cols * 0.52)
      view.print(friends, ground - 2, FRIENDS, text)
      view.print(friends + 5, ground - 2, FIRE[Math.floor(time * 4) % 2]!, (_char, _x, y) =>
        y === 2 ? line : stripes[y === 0 ? 0 : 1]!,
      )
    }

    const left = Math.round((cat.offsetLeft - canvas.offsetLeft) / CELL.width)
    const mood = happy > 0 ? 'happy' : isNear ? 'awake' : 'asleep'
    view.print(left, ground - 2, CAT[mood], stripes[5]!)
    if (mood === 'asleep') {
      const age = (time * 0.4) % 1
      view.put(left + 9 + age * 3, ground - 3 - age * 2, age > 0.5 ? 'Z' : 'z', mix(text, theme.bg, 1 - age * 0.8))
    }
    if (mood === 'happy') {
      for (let heart = 0; heart < 3; heart++) {
        const age = (time * 0.7 + heart / 3) % 1
        view.print(left + 2 + heart * 3, ground - 3 - age * 3, ['<3'], mix(stripes[0]!, theme.bg, 1 - age * 0.7))
      }
    }

    if (isWinter) {
      for (const { speed, x, y } of flakes) {
        const row = (y * rows + time * speed) % rows
        if (row < ground)
          view.put(
            x * cols + Math.sin(time + x * 20),
            row,
            x > 0.5 ? '.' : '*',
            mix(isNight ? light : line, theme.bg, 0.75),
          )
      }
    } else if (isNight) {
      for (const { phase, x, y } of flies) {
        if (Math.sin(time * 1.4 + phase) > 0)
          view.put(x * cols + Math.sin(time * 0.4 + phase) * 4, ground - 1 - y * 5, '.', stripes[1]!)
      }
    } else {
      for (let bird = 0; bird < 3; bird++) {
        view.put((time * 3 + bird * 5 + 20) % (cols + 20), 2 + bird, Math.floor(time * 3 + bird) % 2 ? 'v' : '~', line)
      }
    }
  })

  const setNear = (value: boolean) => {
    isNear = value
    if (screen.isStill) screen.render()
  }
  cat.addEventListener('pointerenter', () => setNear(true))
  cat.addEventListener('pointerleave', () => setNear(false))
  cat.addEventListener('focus', () => setNear(true))
  cat.addEventListener('blur', () => setNear(false))
  cat.addEventListener('click', () => {
    happy = 3
    if (screen.isStill) screen.render()
  })
}
