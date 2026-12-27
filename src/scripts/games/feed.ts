import { approach, BALLOON, clamp, hasRoom } from './game.ts'
import type { Game, Round } from './game.ts'

const BIRD = { across: 5, down: 2 }

export const feed: Game = {
  fits: (size) => hasRoom(size, 32, 20),
  id: 'feed',
  keys: 'Move with the arrow keys or the mouse.',
  start: ({ cols, rows, top }, random) => {
    const ground = rows - 5
    const reach = Math.max(1, cols / 60)
    let birds: Bird[] = []
    let crumbs: Thing[] = []
    let hearts: Thing[] = []
    let needles: Thing[] = []
    let flock = { col: 0, direction: 1, row: 0, total: 1 }
    let isSafe = 0
    let nextCrumb = 0
    let nextNeedle = 1.5
    let time = 0
    let wave = 0
    let x = cols / 2

    const gather = () => {
      const across = clamp(Math.floor((cols - 10) / BIRD.across), 5, 12)
      const down = clamp(Math.floor(rows / 7), 2, 5)
      birds = Array.from({ length: across * down }, (_, index) => ({
        col: (index % across) * BIRD.across,
        row: Math.floor(index / across) * BIRD.down,
      }))
      flock = { col: 1, direction: 1, row: top + Math.min(wave, 4), total: birds.length }
      needles = []
    }

    const round: Round & { hearts: number } = {
      draw: ({ mix, print, theme }) => {
        const isUp = Math.floor(time * 3) % 2 === 0
        for (const { col, row } of birds)
          print(flock.col + col, flock.row + row, [isUp ? '^v^' : '-v-'], theme.stripes[(row / BIRD.down) % 2 ? 4 : 3]!)
        for (const { col, row } of crumbs) print(col, row, ['o'], theme.stripes[1]!)
        for (const { col, row } of needles) print(col, row, ['!'], theme.accent)
        for (const { age, col, row } of hearts) print(col - 1, row - age * 3, ['<3'], mix(theme.stripes[0]!, 1.2 - age))
        if (isSafe > 0 && Math.floor(time * 10) % 2 === 0) return
        print(x - 2.5, ground, BALLOON, theme.stripes[0]!)
        print(x - 0.5, ground + 3, ['u'], theme.text)
      },
      hearts: 3,
      isOver: false,
      score: 0,
      step: (delta, { aim, dx }) => {
        time += delta
        isSafe = Math.max(0, isSafe - delta)
        x = clamp(
          aim === undefined ? x + dx * 38 * reach * delta : approach(x, aim, 70 * reach * delta),
          2.5,
          cols - 2.5,
        )

        const left = Math.min(...birds.map(({ col }) => col))
        const right = Math.max(...birds.map(({ col }) => col)) + 3
        const hurry = 1 - birds.length / flock.total
        flock.col += flock.direction * (4 + wave * 1.5 + hurry ** 2 * 14) * reach * delta
        if ((flock.direction > 0 && flock.col + right > cols - 1) || (flock.direction < 0 && flock.col + left < 1)) {
          flock.direction *= -1
          flock.row += 1
        }

        nextCrumb -= delta
        if (nextCrumb <= 0) {
          nextCrumb = 0.34
          crumbs.push({ age: 0, col: x - 0.5, row: ground - 1 })
        }
        nextNeedle -= delta
        if (nextNeedle <= 0) {
          nextNeedle = Math.max(0.4, 1.2 - wave * 0.12) * (0.6 + random() * 0.8)
          const bird = birds[Math.floor(random() * birds.length)]!
          needles.push({ age: 0, col: flock.col + bird.col + 1, row: flock.row + bird.row + 1 })
        }

        for (const crumb of crumbs) {
          crumb.row -= 26 * delta
          const index = birds.findIndex(
            ({ col, row }) =>
              Math.abs(flock.col + col + 1 - crumb.col) < 2.2 && Math.abs(flock.row + row - crumb.row) < 0.8,
          )
          if (index === -1) continue
          hearts.push({ age: 0, col: crumb.col, row: crumb.row })
          birds.splice(index, 1)
          crumb.row = -9
          round.score += 10
        }
        for (const needle of needles) {
          needle.row += (10 + wave) * delta
          if (isSafe > 0 || Math.abs(needle.col - x + 0.5) > 2 || needle.row < ground || needle.row > ground + 3)
            continue
          needle.row = rows + 9
          isSafe = 1.6
          round.hearts--
        }
        for (const heart of hearts) heart.age += delta * 1.4
        crumbs = crumbs.filter(({ row }) => row > -1)
        hearts = hearts.filter(({ age }) => age < 1)
        needles = needles.filter(({ row }) => row < rows)

        if (birds.length === 0) {
          wave++
          round.score += 50
          gather()
        }
        const lowest = flock.row + Math.max(...birds.map(({ row }) => row))
        if (round.hearts < 1 || lowest >= ground) round.isOver = true
      },
    }
    gather()
    return round
  },
  title: 'Feed the birds',
  touch: 'Slide your finger to move. Watch out for needles.',
  touchMode: 'aim',
}

interface Bird {
  col: number
  row: number
}

interface Thing extends Bird {
  age: number
}
