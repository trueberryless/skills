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
const KITTEN = [' /\\_/\\ ', '(=^.^=)~']
const KITTEN_PETS = 5
const WINTER = new Set([11, 0, 1])

export function startMeadow(canvas: HTMLCanvasElement, cat: HTMLButtonElement) {
  const random = createRandom(21)
  const month = new Date().getMonth()
  const isWinter = WINTER.has(month)
  const grass = Array.from({ length: 400 }, () => random())
  const flakes = Array.from({ length: 70 }, () => ({ speed: 1.4 + random() * 1.6, x: random(), y: random() }))
  const flies = Array.from({ length: 9 }, () => ({ phase: random() * 9, x: random(), y: random() }))
  const hour = new Date().getHours()
  const isNewYear =
    (month === 11 && new Date().getDate() === 31 && hour >= 18) || (month === 0 && new Date().getDate() === 1)
  const spots: Record<'fire' | 'house' | 'tree', Spot> = {
    fire: { bottom: 0, left: 0, right: 0, top: 0 },
    house: { bottom: 0, left: 0, right: 0, top: 0 },
    tree: { bottom: 0, left: 0, right: 0, top: 0 },
  }
  let happy = 0
  let isLit = hour >= 6
  let pets = 0
  let shake = 0
  let sparks = 0
  let isNear = false
  let last = 0

  const screen = new Screen(canvas, (view, time) => {
    const delta = Math.min(0.1, Math.max(0, time - last))
    last = time
    happy = Math.max(0, happy - delta)
    shake = Math.max(0, shake - delta)
    sparks = Math.max(0, sparks - delta)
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
      if (char === '%') return isLit ? (isNight ? stripes[1]! : light) : mix(line, theme.bg, 0.45)
      if (y >= 6 && x >= 10 && x <= 12) return text
      return y < 4 && y > 0 && isWinter && x < 20 ? light : line
    })
    spots.house = { bottom: ground, left: house, right: house + 20, top: ground - 7 }
    if (!isLit) view.put(house + 14 + ((time * 0.5) % 1) * 2, ground - 3 - ((time * 0.5) % 1) * 1.4, 'z', text)
    for (let puff = 0; puff < 3; puff++) {
      const age = (time * 0.35 + puff / 3) % 1
      view.put(
        house + 13.5 + Math.sin(age * 5 + puff) * 1.5 + age * 3,
        ground - 8 - age * 4,
        age > 0.6 ? '.' : 'o',
        mix(line, theme.bg, 1 - age * 0.7),
      )
    }

    const left = Math.round((cat.offsetLeft - canvas.offsetLeft) / CELL.width)
    const tree = isWide ? Math.max(Math.round(cols * 0.34), house + 21) : Math.min(22, left - 10)
    const hasTree = isWide || tree > 19
    spots.tree = { bottom: ground, left: tree, right: hasTree ? tree + 11 : -1, top: ground - 5 }
    const wobble = shake > 0 ? Math.round(Math.sin(shake * 26) * 0.9) : 0
    const leaves = hasTree && shake > 0 ? 14 : 0
    for (let leafIndex = 0; leafIndex < leaves; leafIndex++) {
      const fall = (2.4 - shake) * (2 + (leafIndex % 4))
      view.put(
        tree + ((leafIndex * 7) % 13) - 1,
        ground - 5 + fall,
        fall > 5 ? ' ' : isWinter ? '*' : ',',
        isWinter ? light : leaf,
      )
    }
    const pine = isWinter ? PINE : TREE
    view.print(tree + wobble, ground - 5, hasTree ? pine : [], (char, x, y) => {
      if (isWinter && (char === '_' || char === '*')) {
        const isOn = Math.floor(time * 1.5 + x + y) % 3 !== 0
        return char === '*' ? stripes[1]! : isOn ? stripes[(x + y * 2) % 5]! : mix(leaf, theme.bg, 0.5)
      }
      return char === '@' || isWinter ? leaf : line
    })
    if (isWide) view.print(cols * 0.88, ground - 5, isWinter ? PINE : TREE, mix(leaf, theme.bg, 0.7))

    if (isWide) {
      const friends = Math.round(cols * 0.52)
      spots.fire = { bottom: ground, left: friends, right: friends + 13, top: ground - 3 }
      view.print(
        friends,
        ground - 2,
        sparks > 0 ? ['\\\\o       o//', '  |_     _|  ', '_/ |_   _| \\\\_'] : FRIENDS,
        text,
      )
      const flying = sparks > 0 ? 12 : 0
      for (let spark = 0; spark < flying; spark++) {
        const age = (3 - sparks) * (0.7 + (spark % 4) * 0.2) - spark * 0.06
        if (age > 0 && age < 2)
          view.put(
            friends + 6 + Math.sin(spark * 2.4) * age * 4,
            ground - 3 - age * 4.5,
            age > 1.2 ? '.' : '*',
            stripes[spark % 2]!,
          )
      }
      view.print(friends + 5, ground - 2, FIRE[Math.floor(time * 4) % 2]!, (_char, _x, y) =>
        y === 2 ? line : stripes[y === 0 ? 0 : 1]!,
      )
    }

    const mood = happy > 0 ? 'happy' : isNear ? 'awake' : 'asleep'
    view.print(left, ground - 2, CAT[mood], stripes[5]!)
    if (pets >= KITTEN_PETS) view.print(left - 10, ground - 1, KITTEN, stripes[1]!)
    if (isNewYear) drawFireworks(view, time, ground)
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

  const getSpot = (event: MouseEvent) => {
    const { col, row } = screen.at(event)
    return (Object.keys(spots) as (keyof typeof spots)[]).find((name) => {
      const { bottom, left, right, top } = spots[name]
      return col >= left && col <= right && row >= top && row <= bottom + 1
    })
  }
  canvas.addEventListener('pointermove', (event) => {
    canvas.style.cursor = getSpot(event) ? 'pointer' : ''
  })
  canvas.addEventListener('click', (event) => {
    const spot = getSpot(event)
    if (spot === 'fire') sparks = 3
    if (spot === 'house') isLit = !isLit
    if (spot === 'tree') shake = 2.4
    if (screen.isStill) screen.render()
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
    pets++
    if (screen.isStill) screen.render()
  })
}

function drawFireworks(view: Screen, time: number, ground: number) {
  for (let rocket = 0; rocket < 3; rocket++) {
    const clock = time * 0.45 + rocket * 0.37
    const [round, age] = [Math.floor(clock), clock % 1]
    const random = createRandom(round * 7 + rocket * 31 + 5)
    random()
    const [col, row] = [view.cols * (0.15 + random() * 0.7), 2 + random() * (ground - 11)]
    const color = view.theme.stripes[Math.floor(random() * 5)]!
    if (age < 0.35) {
      view.put(col, ground - (ground - row) * (age / 0.35), '|', color)
      continue
    }
    const spread = Math.sqrt((age - 0.35) / 0.65)
    for (let ray = 0; ray < 16; ray++) {
      const angle = (ray / 16) * Math.PI * 2
      for (const reach of [0.55, 1]) {
        view.put(
          col + Math.cos(angle) * spread * 9 * reach,
          row + Math.sin(angle) * spread * 4.5 * reach + spread,
          age > 0.8 ? '.' : '*',
          mix(color, view.theme.bg, 1.35 - age),
        )
      }
    }
  }
}

interface Spot {
  bottom: number
  left: number
  right: number
  top: number
}
