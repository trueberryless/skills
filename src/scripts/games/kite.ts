import { clamp, hasRoom } from './game.ts'
import type { Game, Press, Round } from './game.ts'

const TURNS: Partial<Record<Press, Spot>> = {
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
}

export const kite: Game = {
  fits: (size) => hasRoom(size, 28, 18),
  id: 'kite',
  keys: 'Steer with the arrow keys. The sky has no edges.',
  start: ({ cols, rows, top }, random) => {
    const across = Math.floor(cols / 2)
    const quickest = cols > 90 ? 0.045 : 0.065
    const slowest = cols > 90 ? 0.1 : 0.15
    const middle = { x: Math.floor(across / 2), y: Math.floor(rows / 2) }
    const tail: Spot[] = Array.from({ length: 4 }, (_, index) => ({ ...middle, x: middle.x - index }))
    const turns: Spot[] = []
    let direction = { x: 1, y: 0 }
    let growing = 0
    let waiting = 0

    const isOnTail = ({ x, y }: Spot) => tail.some((spot) => spot.x === x && spot.y === y)
    const release = (): Spot => {
      for (;;) {
        const spot = { x: Math.floor(random() * across), y: top + Math.floor(random() * (rows - top)) }
        if (!isOnTail(spot)) return spot
      }
    }
    const balloons = Array.from({ length: clamp(Math.round((cols * rows) / 700), 3, 10) }, release)

    const round: Round = {
      draw: ({ mix, print, theme }) => {
        for (let row = 1; row < rows; row += 3)
          print(row % 2 ? 1 : 5, row, ['.       '.repeat(Math.ceil(cols / 8))], mix(theme.line, 0.35))
        for (const [index, { x, y }] of tail.entries()) {
          if (index === 0) continue
          const color = theme.stripes[[0, 1, 4][Math.floor(index / 3) % 3]!]!
          print(x * 2, y, [index % 3 === 0 ? '><' : '~~'], index % 3 === 0 ? color : mix(theme.text, 0.6))
        }
        for (const [index, { x, y }] of balloons.entries())
          print(x * 2, y, ['()'], theme.stripes[[0, 1, 4][index % 3]!]!)
        print(tail[0]!.x * 2, tail[0]!.y, ['<>'], theme.accent)
      },
      isOver: false,
      score: 0,
      step: (delta, { presses }) => {
        for (const press of presses) {
          const turn = TURNS[press]
          const last = turns.at(-1) ?? direction
          if (turn && turns.length < 2 && turn.x !== -last.x && turn.y !== -last.y) turns.push(turn)
        }
        waiting += delta
        if (waiting < Math.max(quickest, slowest - round.score * 0.002)) return
        waiting = 0
        direction = turns.shift() ?? direction
        const head = {
          x: (tail[0]!.x + direction.x + across) % across,
          y: (tail[0]!.y + direction.y + rows) % rows,
        }
        if (growing > 0) growing--
        else tail.pop()
        if (isOnTail(head)) {
          round.isOver = true
          return
        }
        tail.unshift(head)
        const caught = balloons.findIndex(({ x, y }) => x === head.x && y === head.y)
        if (caught === -1) return
        round.score++
        growing += 2
        balloons[caught] = release()
      },
    }
    return round
  },
  title: 'Kite tail',
  touch: 'Swipe to steer. The sky has no edges.',
  touchMode: 'swipe',
}

interface Spot {
  x: number
  y: number
}
