import { BALLOON, clamp, hasRoom } from './game.ts'
import type { Game, Round } from './game.ts'
import { drawLandscape } from './landscape.ts'

const GRAVITY = 30
const PUFF = -12.5
const SPACING = 26
const WALL = 5

export const needle: Game = {
  fits: (size) => hasRoom(size, 32, 20),
  id: 'needle',
  keys: 'Press Space to puff the burner.',
  start: ({ cols, rows }, random) => {
    const x = Math.round(cols * 0.2)
    const widest = clamp(Math.round(rows * 0.38), 8, 13)
    const walls: Wall[] = []
    let distance = 0
    let flame = 0
    let time = 0
    let speed = PUFF * 0.8
    let y = rows * 0.35

    const addWall = (left: number) => {
      const gap = Math.max(8, widest - Math.floor(round.score / 8))
      const last = walls.at(-1)?.top ?? y - 2
      walls.push({
        gap,
        isPassed: false,
        left,
        top: clamp(Math.round(last + (random() - 0.5) * 14), 2, rows - gap - 3),
      })
    }

    const round: Round = {
      draw: (pen) => {
        const { print, theme } = pen
        drawLandscape(pen, distance, time)
        for (const { gap, left, top } of walls) {
          const upper = Array.from({ length: top }, (_, row) =>
            row === top - 1 ? '  V  ' : row === top - 2 ? ' \\:/ ' : '||:||',
          )
          print(left, 0, upper, theme.stripes[4]!)
          const height = rows - 1 - top - gap
          const lower = Array.from({ length: height }, (_, row) =>
            row === 0 ? '  ^  ' : row === 1 ? ' /:\\ ' : '||:||',
          )
          print(left, top + gap, lower, theme.leaf)
        }
        print(x, y, BALLOON, theme.stripes[0]!)
        print(x + 2, y + 3, ['u'], theme.text)
        if (flame > 0) print(x + 2, y + 4, ['*'], theme.stripes[1]!)
      },
      isOver: false,
      score: 0,
      step: (delta, { presses }) => {
        flame = Math.max(0, flame - delta)
        if (presses.length > 0) {
          speed = PUFF
          flame = 0.18
        }
        speed += GRAVITY * delta
        y += speed * delta
        if (y < 0) {
          y = 0
          speed = 0
        }

        const pace = Math.min(24, 14 + round.score * 0.3)
        distance += pace * delta
        time += delta
        for (const wall of walls) wall.left -= pace * delta
        if (walls[0] && walls[0].left < -WALL) walls.shift()
        while (walls.at(-1)!.left < cols) addWall(walls.at(-1)!.left + SPACING)

        for (const wall of walls) {
          if (!wall.isPassed && wall.left + WALL < x) {
            wall.isPassed = true
            round.score++
          }
          const isBeside = wall.left < x + 4 && wall.left + WALL > x + 1
          if (isBeside && (y + 0.4 < wall.top || y + 3.4 > wall.top + wall.gap)) round.isOver = true
        }
        if (y + 4 > rows - 1) round.isOver = true
      },
    }
    addWall(x + SPACING * 1.4)
    return round
  },
  title: 'Needle point',
  touch: 'Tap to puff the burner.',
  touchMode: 'tap',
}

interface Wall {
  gap: number
  isPassed: boolean
  left: number
  top: number
}
