import { approach, clamp, hasRoom } from './game.ts'
import type { Game, Round } from './game.ts'

const FEW = 4
const HEIGHT = 2

export const pop: Game = {
  fits: (size) => hasRoom(size, 30, 24),
  id: 'pop',
  keys: 'Move the trampoline with the arrow keys or the mouse.',
  start: ({ cols, rows, top }, random) => {
    const across = clamp(Math.floor((cols - 1) / 4), 6, 14)
    const size = Math.floor((cols - 1) / across)
    const middle = Math.floor((size - 3) / 2)
    const side = ':'.repeat(middle)
    const lines = [`(${side}|${side})`, `${' '.repeat(middle + 1)}'`]
    const down = clamp(Math.floor(rows / 8), 3, 6)
    const edge = Math.floor((cols - across * size + 1) / 2)
    const floor = rows - 3
    const reach = Math.max(1, cols / 60)
    const rush = clamp(rows / 40, 1, 1.7)
    const width = clamp(Math.round(cols * 0.15), 9, 21)
    let ball = { col: cols / 2, row: floor - 1, speedX: 0, speedY: 0 }
    let balloons: Target[] = []
    let bangs: (Target & { age: number })[] = []
    let hits = 0
    let trail: { col: number; row: number }[] = []
    let waiting = 1
    let wave = 0
    let x = cols / 2

    const fill = () => {
      balloons = Array.from({ length: across * down }, (_, index) => ({
        col: edge + (index % across) * size,
        color: Math.floor(index / across),
        row: top + Math.floor(index / across) * HEIGHT,
      }))
    }
    const serve = () => {
      ball = { col: x, row: floor - 1, speedX: 0, speedY: 0 }
      trail = []
      waiting = 1
    }

    const round: Round & { hearts: number } = {
      draw: ({ mix, print, theme }) => {
        const colors = [0, 1, 4, 3, 5, 0].map((index) => theme.stripes[index]!)
        for (const { col, color, row } of balloons) print(col, row, lines, colors[color]!)
        for (const { age, col, color, row } of bangs) print(col + middle, row, ['\\*/'], mix(colors[color]!, 1 - age))
        for (const [index, { col, row }] of trail.entries())
          print(col, row, ['.'], mix(theme.line, index / trail.length))
        print(x - width / 2, floor, [`\\${'_'.repeat(width - 2)}/`], theme.text)
        print(ball.col - 0.5, ball.row, ['@'], theme.accent)
      },
      hearts: 3,
      isOver: false,
      score: 0,
      step: (delta, { aim, dx }) => {
        x = clamp(
          aim === undefined ? x + dx * 46 * reach * delta : approach(x, aim, 100 * reach * delta),
          width / 2,
          cols - width / 2,
        )
        for (const bang of bangs) bang.age += delta * 4
        bangs = bangs.filter(({ age }) => age < 1)

        if (waiting > 0) {
          waiting -= delta
          ball.col = x
          if (waiting <= 0) Object.assign(ball, { speedX: (random() - 0.5) * 16 * reach, speedY: -14 * rush })
          return
        }

        if (balloons.length <= FEW) {
          for (const balloon of balloons)
            balloon.col = approach(balloon.col, clamp(ball.col - size / 2, 0, cols - size), 7 * reach * delta)
        }

        const before = ball.row
        ball.col += ball.speedX * delta
        ball.row += ball.speedY * delta
        trail = [...trail, { col: ball.col - 0.5, row: ball.row }].slice(-9)
        if (ball.col < 0.5 || ball.col > cols - 0.5) {
          ball.col = clamp(ball.col, 0.5, cols - 0.5)
          ball.speedX *= -1
        }
        if (ball.row < 0) {
          ball.row = 0
          ball.speedY = Math.abs(ball.speedY)
        }

        const pace = Math.min(25, 14 + wave * 1.5 + hits * 0.06) * rush
        const index = balloons.findIndex(
          ({ col, row }) =>
            ball.col > col - 0.3 && ball.col < col + size - 0.7 && ball.row > row - 0.4 && ball.row < row + 1.6,
        )
        if (index !== -1) {
          const [target] = balloons.splice(index, 1)
          bangs.push({ ...target!, age: 0 })
          hits++
          round.score += 5
          const isFromSide = before > target!.row - 0.4 && before < target!.row + 1.6
          if (isFromSide) ball.speedX *= -1
          else ball.speedY *= -1
          ball.speedY = Math.sign(ball.speedY) * pace
        }

        const offset = (ball.col - x) / (width / 2)
        if (ball.speedY > 0 && before <= floor && ball.row >= floor - 0.5 && Math.abs(offset) < 1.12) {
          ball.row = floor - 0.5
          ball.speedX = offset * 26 * reach + ball.speedX * 0.15
          ball.speedY = -pace
        }
        if (ball.row > rows) {
          round.hearts--
          if (round.hearts < 1) round.isOver = true
          else serve()
        }
        if (balloons.length === 0) {
          wave++
          round.score += 50
          fill()
          serve()
        }
      },
    }
    fill()
    return round
  },
  title: 'Pop',
  touch: 'Slide your finger to move the trampoline.',
  touchMode: 'aim',
}

interface Target {
  col: number
  color: number
  row: number
}
