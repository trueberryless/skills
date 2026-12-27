import { describe, expect, test } from 'vitest'

import { createRandom } from '../../src/scripts/ascii/random.ts'
import { getSize } from '../../src/scripts/games/game.ts'
import type { Game, Input, Pen, Press, Round, Size } from '../../src/scripts/games/game.ts'
import { GAMES, pickGame } from '../../src/scripts/games/pool.ts'

const FRAME = 1 / 60
const CELL = { height: 16, width: 9 }
const SCREENS: Record<string, Size> = {
  desktop: getSize(1920, 1080, CELL),
  laptop: getSize(1440, 900, CELL),
  'large phone': getSize(430, 930, CELL),
  phone: getSize(390, 760, CELL),
  'small laptop': getSize(1280, 680, CELL),
  'small phone': getSize(320, 568, CELL),
  tablet: getSize(820, 1100, CELL),
}
const SIDEWAYS = getSize(740, 360, CELL)
const IDLE: Input = { aim: undefined, dx: 0, isUp: false, presses: [] }

type Drawing = { col: number; line: string; row: number }[]
type Bot = (drawing: Drawing, size: Size, frame: number) => Partial<Input>

const find = (drawing: Drawing, text: string) => drawing.filter(({ line }) => line.includes(text))

const jump: { isRising: boolean; target?: Drawing[number] | undefined } = { isRising: false }

const BOTS: Record<string, Bot> = {
  feed: (drawing, { cols }, frame) => {
    const birds = [...find(drawing, '^v^'), ...find(drawing, '-v-')]
    const needles = find(drawing, '!')
    const wish = birds.length > 0 ? birds[Math.floor(frame / 40) % birds.length]!.col + 1 : cols / 2
    const danger = needles.find(({ col, row }) => row > 14 && Math.abs(col - wish) < 4)
    return { aim: danger ? wish + (danger.col > wish ? -7 : 7) : wish }
  },
  hop: (drawing, _size, frame) => {
    const [cat] = find(drawing, ' /\\_/\\ ')
    if (!cat) return {}
    const perches = find(drawing, ' .-. ')
    const isRising = find(drawing, '^.^').length > 0
    if (frame === 0 || (isRising && !jump.isRising)) {
      const feet = cat.row + 2
      const [next] = perches
        .filter(({ col, row }) => row > feet - 7 && row < feet - 2 && Math.abs(col - cat.col) < 28)
        .toSorted((a, b) => Math.abs(a.col - cat.col) - Math.abs(b.col - cat.col))
      jump.target = next
    }
    jump.isRising = isRising
    const { target } = jump
    if (!target) return {}
    const distance = ({ col, row }: Drawing[number]) => Math.abs(col - target.col) + Math.abs(row - target.row)
    const [same] = perches.toSorted((a, b) => distance(a) - distance(b))
    if (!same) return {}
    jump.target = same
    return { aim: same.col + 2.5 }
  },
  kite: (drawing) => {
    const [head] = find(drawing, '<>')
    const [balloon] = find(drawing, '()')
    if (!head || !balloon) return {}
    if (head.col !== balloon.col) return { presses: [head.col < balloon.col ? 'right' : 'left'] }
    return { presses: [head.row < balloon.row ? 'down' : 'up'] }
  },
  needle: (drawing, { rows }) => {
    const balloon = find(drawing, '(|:|)')[0]!
    const tip = find(drawing, '  ^  ').find(({ col }) => col + 5 > balloon.col)
    const floor = tip?.row ?? rows * 0.6
    return balloon.row + 3 > floor - 1.5 ? { presses: ['act'] } : {}
  },
  pop: (drawing, _size, frame) => ({ aim: find(drawing, '@')[0]!.col + 0.5 + Math.sin(frame / 50) * 3.5 }),
  rise: (drawing) => ({ presses: [stack(drawing)] }),
}

const GOALS: Record<string, number> = { feed: 200, hop: 400, kite: 8, needle: 15, pop: 180, rise: 60 }

function stack(drawing: Drawing): Press {
  const heads = drawing.filter(({ line }) => ['()', '.', '.--.', '.-.', ' .--. '].includes(line))
  const down = (heads.length - 12) / 10
  const [origin, beside, above] = [heads[0]!, heads[1]!, heads[10]!]
  const [width, height] = [beside.col - origin.col, origin.row - above.row]
  const board = Array.from({ length: down }, (_row, y) =>
    Array.from({ length: 10 }, (_col, x) => heads[y * 10 + x]!.line !== '.'),
  )
  const piece = heads
    .slice(down * 10 + 4, down * 10 + 8)
    .map(({ col, row }) => ({ x: (col - origin.col) / width, y: (origin.row - row) / height }))
  const left = Math.min(...piece.map(({ x }) => x))
  let best = { cost: Infinity, turns: 0, x: 0 }
  let shape = piece
  for (let turns = 0; turns < 4; turns++) {
    const [minX, minY] = [Math.min(...shape.map(({ x }) => x)), Math.min(...shape.map(({ y }) => y))]
    shape = shape.map(({ x, y }) => ({ x: x - minX, y: y - minY }))
    for (let x = 0; x + Math.max(...shape.map((block) => block.x)) < 10; x++) {
      const isFree = (y: number) => shape.every((block) => board[block.y + y]?.[block.x + x] === false)
      let y = 0
      while (isFree(y + 1)) y++
      if (!isFree(y)) continue
      const next = structuredClone(board)
      for (const block of shape) next[block.y + y]![block.x + x] = true
      const rows = next.filter((row) => row.includes(false))
      let cost = 0
      for (let col = 0; col < 10; col++) {
        const top = rows.findIndex((row) => row[col])
        if (top === -1) continue
        cost += (rows.length - top) ** 1.5 + rows.slice(top).filter((row) => !row[col]).length * 12
      }
      if (cost < best.cost) best = { cost, turns, x }
    }
    shape = shape.map((block) => ({ x: -block.y, y: block.x }))
  }
  if (best.turns > 0) return 'act'
  return left === best.x ? 'drop' : left < best.x ? 'right' : 'left'
}

const THEME: Pen['theme'] = {
  accent: 'a',
  bg: 'b',
  grass: 'g',
  isNight: false,
  leaf: 'l',
  light: 'w',
  line: 'n',
  stripes: ['1', '2', '3', '4', '5', '6'],
  text: 't',
}

function watch(round: Round, size: Size): Drawing {
  const drawing: Drawing = []
  round.draw({
    ...size,
    mix: (color) => color,
    print: (col, row, lines, color) => {
      if (!color || !Number.isFinite(col) || !Number.isFinite(row))
        throw new Error(`Drew ${lines[0]} at ${col}, ${row}`)
      for (const [index, line] of lines.entries()) drawing.push({ col, line, row: row + index })
    },
    theme: THEME,
  })
  return drawing
}

function play(game: Game, size: Size, seed: number, { bot, goal = Infinity, seconds }: Options) {
  const round = game.start(size, createRandom(seed))
  let input = IDLE
  let frame = 0
  for (; frame < seconds * 60 && !round.isOver && round.score < goal; frame++) {
    input = frame % 3 === 0 && bot ? { ...IDLE, ...bot(watch(round, size), size, frame) } : { ...input, presses: [] }
    round.step(FRAME, input)
  }
  watch(round, size)
  return { round, seconds: frame / 60 }
}

interface Options {
  bot?: Bot
  goal?: number
  seconds: number
}

describe.each(GAMES)('$title', (game) => {
  test.each(Object.entries(SCREENS))('fits on a %s', (_name, size) => {
    expect(game.fits(size)).toBe(true)
  })

  test.each(Object.entries(SCREENS))('can be played well on a %s', (_name, size) => {
    const goal = GOALS[game.id]!
    const scores: number[] = []
    for (let seed = 1; seed <= 6 && !scores.some((score) => score >= goal); seed++)
      scores.push(play(game, size, seed, { bot: BOTS[game.id]!, goal, seconds: 90 }).round.score)
    expect(Math.max(...scores)).toBeGreaterThanOrEqual(goal)
  })

  test.skipIf(!game.fits(SIDEWAYS))('can be played well on a phone held sideways', () => {
    const goal = GOALS[game.id]! / 2
    const scores = [1, 2, 3, 4].map((seed) => play(game, SIDEWAYS, seed, { bot: BOTS[game.id]!, goal, seconds: 90 }))
    expect(Math.max(...scores.map(({ round }) => round.score))).toBeGreaterThanOrEqual(goal)
  })

  test('gives people time to find out how it works', () => {
    for (const [name, size] of Object.entries(SCREENS))
      expect(play(game, size, 7, { seconds: 5 }).seconds, name).toBeGreaterThan(1)
  })

  test.skipIf(['hop', 'kite'].includes(game.id))('ends when nobody plays', () => {
    expect(play(game, SCREENS.phone!, 7, { seconds: 400 }).round.isOver).toBe(true)
  })
})

describe('Cat hop', () => {
  const hop = GAMES.find(({ id }) => id === 'hop')!

  test('jumps ten rows high', () => {
    const round = hop.start(SCREENS.phone!, createRandom(1))
    const getRow = () => find(watch(round, SCREENS.phone!), ' /\\_/\\ ')[0]!.row
    const start = getRow()
    let highest = start
    for (let frame = 0; frame < 60; frame++) {
      round.step(FRAME, IDLE)
      highest = Math.min(highest, getRow())
    }
    expect(round.score).toBe(10)
    expect(start - highest).toBeGreaterThan(0)
  })

  test.each(Object.entries(SCREENS))('always has a next balloon within reach on a %s', (_name, size) => {
    const deadEnds: string[] = []
    for (let seed = 1; seed <= 12; seed++) {
      const round = hop.start(size, createRandom(seed))
      for (let frame = 0; frame < 60 * 60 && !round.isOver; frame++) {
        const drawing = frame % 3 === 0 ? watch(round, size) : undefined
        round.step(FRAME, { ...IDLE, ...(drawing ? BOTS.hop!(drawing, size, frame) : {}) })
        if (!drawing || frame % 30 > 0) continue
        const solid = find(drawing, '(|:|)')
        for (const { col, row } of solid) {
          if (row < 8) continue
          const isLeading = solid.some(
            (next) => row - next.row > 0 && row - next.row <= 5.6 && Math.abs(next.col - col) < 26,
          )
          if (!isLeading) deadEnds.push(`seed ${seed}, ${round.score} points: ${Math.round(col)}, ${Math.round(row)}`)
        }
      }
    }
    expect(deadEnds.slice(0, 3)).toEqual([])
  })
})

describe('pickGame', () => {
  test('never picks the same game twice in a row', () => {
    for (const { id } of GAMES) {
      for (let value = 0; value < 1; value += 0.05) expect(pickGame(SCREENS.phone!, id, () => value)?.id).not.toBe(id)
    }
  })

  test('only picks games that fit on the screen', () => {
    const ids = new Set(Array.from({ length: 20 }, (_, index) => pickGame(SIDEWAYS, null, () => index / 20)!.id))
    expect([...ids].toSorted()).toEqual(['feed', 'kite', 'needle'])
    expect(pickGame({ cols: 10, rows: 10, top: 4 }, null)).toBeUndefined()
  })
})
