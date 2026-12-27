import { approach, clamp, hasRoom } from './game.ts'
import type { Game, Round } from './game.ts'

const CAT = {
  down: [' /\\_/\\ ', '( o.o )'],
  up: [' /\\_/\\ ', '( ^.^ )'],
}
const GAP = { from: 4, to: 5.5 }
const GRAVITY = 52
const JUMP = -32.7
const ROCKET = -56
const WIDE = 5
const WIDTH = 7

export const hop: Game = {
  fits: (size) => hasRoom(size, 30, 30),
  id: 'hop',
  keys: 'Move with the arrow keys or the mouse.',
  start: ({ cols, rows }, random) => {
    const start = rows - 8
    const count = Math.max(1, Math.round(cols / 40))
    const lanes = Array.from({ length: count }, (_, index): Perch => {
      const home = index === 0 ? cols / 2 - 2 : random() * (cols - WIDE)
      return { home, kind: 'still', left: home, poppedAt: 0, row: start }
    })
    let perches = [...lanes]
    let camera = 0
    let speed = JUMP
    let time = 0
    let x = cols / 2 - WIDTH / 2
    let y = start - 2

    const grow = () => {
      for (const [index, lane] of lanes.entries()) {
        let last = lane
        while (last.row > camera - 8) {
          const height = start - last.row
          const row = last.row - GAP.from - random() * Math.min(GAP.to - GAP.from, height / 60)
          const step = (random() - 0.5) * 26
          const isOutside = last.home + step < 0 || last.home + step > cols - WIDE
          const home = clamp(last.home + (isOutside ? -step : step), 0, cols - WIDE)
          const luck = random()
          const kind = luck < 0.06 && height > 20 ? 'rocket' : luck < 0.3 && height > 60 ? 'drifting' : 'still'
          last = { home, kind, left: home, poppedAt: 0, row }
          perches.push(last)
          if (height > 20 && random() < 0.35) {
            const left = random() * (cols - WIDE)
            perches.push({ home: left, kind: 'thin', left, poppedAt: 0, row: row + 2 })
          }
        }
        lanes[index] = last
      }
    }

    const round: Round = {
      draw: ({ mix, print, theme }) => {
        const colors = {
          drifting: theme.stripes[4]!,
          rocket: theme.stripes[1]!,
          still: theme.leaf,
          thin: theme.stripes[0]!,
        }
        for (let row = 0; row < rows; row++) {
          const star = Math.floor(camera) + row
          for (let col = Math.abs(star * 37) % 41; col < cols; col += 41)
            if (star % 3 === 0) print(col, row, ['.'], mix(theme.line, 0.4))
        }
        for (const { kind, left, poppedAt, row } of perches) {
          const top = row - camera
          if (poppedAt > 0) {
            if (time - poppedAt < 0.25) print(left, top, [' \\ / ', '- * -', ' / \\ '], colors[kind])
            continue
          }
          print(left, top, [' .-. ', kind === 'thin' ? '(   )' : '(|:|)', ' \\_/ '], colors[kind])
          if (kind === 'rocket') print(left + 2, top + 3, [Math.floor(time * 8) % 2 ? '*' : "'"], theme.accent)
        }
        print(x, y - camera, speed < 0 ? CAT.up : CAT.down, theme.stripes[5]!)
      },
      isOver: false,
      score: 0,
      step: (delta, { aim, dx }) => {
        time += delta
        for (const perch of perches) {
          if (perch.kind === 'drifting')
            perch.left = clamp(perch.home + Math.sin(time * 1.1 + perch.row) * 6, 0, cols - WIDE)
        }
        if (aim === undefined) {
          x += dx * 34 * delta
          if (x < -WIDTH) x = cols
          if (x > cols) x = -WIDTH
        } else x = approach(x, Math.max(-2, Math.min(cols - WIDTH + 2, aim - WIDTH / 2)), 44 * delta)

        const before = y + 2
        speed += GRAVITY * delta
        y += speed * delta
        const perch = perches.find(
          ({ left, poppedAt, row }) =>
            speed > 0 && poppedAt === 0 && before <= row + 0.2 && y + 2 >= row && x + 6 > left && x + 1 < left + 5,
        )
        if (perch) {
          y = perch.row - 2
          speed = perch.kind === 'rocket' ? ROCKET : JUMP
          if (perch.kind === 'thin') perch.poppedAt = time
        }

        camera = Math.min(camera, y - rows * 0.4)
        round.score = Math.max(round.score, Math.floor(start - 2 - y))
        perches = perches.filter(({ row }) => row < camera + rows + 4)
        grow()
        if (y - camera > rows) round.isOver = true
      },
    }
    grow()
    return round
  },
  title: 'Cat hop',
  touch: 'Slide your finger to steer the cat.',
  touchMode: 'aim',
}

interface Perch {
  home: number
  kind: 'drifting' | 'rocket' | 'still' | 'thin'
  left: number
  poppedAt: number
  row: number
}
