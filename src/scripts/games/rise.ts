import type { Game, Round, Size } from './game.ts'

const ACROSS = 10
const CELLS = [
  { height: 3, lines: [' .--. ', '(    )', " '--' "], width: 6 },
  { height: 2, lines: ['.--.', '\\__/'], width: 4 },
  { height: 2, lines: ['.-.', '\\_/'], width: 3 },
]
const HIGHEST = 18
const LOWEST = 12
const KICKS = [0, -1, 1, -2, 2]
const POINTS = [0, 10, 30, 60, 100]
const SHAPES = ['....XXXX........', 'XXXX', '.X.XXX...', '.XXXX....', 'XX..XX...', 'X..XXX...', '..XXXX...']

export const rise: Game = {
  fits: (size) => getCell(size) !== undefined,
  id: 'rise',
  keys: 'Arrow keys move, Space turns, the up arrow lifts faster.',
  start: (screen, random) => {
    const cell = getCell(screen)!
    const down = getDown(screen, cell)
    const edge = Math.floor((screen.cols - ACROSS * cell.width) / 2)
    const ceiling = screen.top + Math.floor((screen.rows - screen.top - (down + 3) * cell.height) / 2)
    const board: (number | undefined)[][] = Array.from({ length: down }, () => createRow())
    let bag: number[] = []
    let lines = 0
    let pops: { age: number; row: number }[] = []
    let resting = 0
    let waiting = 0

    const deal = (): Piece => {
      if (bag.length === 0) bag = SHAPES.map((_, index) => index)
      const [kind] = bag.splice(Math.floor(random() * bag.length), 1)
      const size = Math.sqrt(SHAPES[kind!]!.length)
      const blocks = [...SHAPES[kind!]!].flatMap((char, index) =>
        char === 'X' ? [{ x: index % size, y: Math.floor(index / size) }] : [],
      )
      return { blocks, kind: kind!, size, x: Math.floor((ACROSS - size) / 2), y: kind === 0 ? -1 : 0 }
    }
    const isFree = ({ blocks, x, y }: Piece) =>
      blocks.every((block) => {
        const [col, row] = [block.x + x, block.y + y]
        return col >= 0 && col < ACROSS && row < down && (row < 0 || board[row]![col] === undefined)
      })
    const tryPiece = (next: Piece) => {
      if (!isFree(next)) return false
      piece = next
      resting = 0
      return true
    }
    const rotate = () => {
      const blocks = piece.blocks.map(({ x, y }) => ({ x: piece.size - 1 - y, y: x }))
      KICKS.some((kick) => tryPiece({ ...piece, blocks, x: piece.x + kick }))
    }
    const lock = () => {
      for (const block of piece.blocks) {
        const row = board[block.y + piece.y]
        if (row) row[block.x + piece.x] = piece.kind
      }
      const full = board.flatMap((row, index) => (row.every((kind) => kind !== undefined) ? [index] : []))
      for (const index of full) {
        board.splice(index, 1)
        board.unshift(createRow())
        pops.push({ age: 0, row: index })
      }
      round.score += 1 + POINTS[full.length]! * (1 + Math.floor(lines / 8))
      lines += full.length
      piece = next
      next = deal()
      resting = 0
      waiting = 0
      if (!isFree(piece)) round.isOver = true
    }

    let piece = deal()
    let next = deal()
    const round: Round = {
      draw: ({ mix, print, theme }) => {
        const colors = [4, 1, 0, 3, 5, 0, 4].map((index) => theme.stripes[index]!)
        const blow = (col: number, row: number, color: string, text = cell.lines) =>
          print(edge + col * cell.width, ceiling + (down - 1 - row) * cell.height, text, color)
        for (let row = 0; row < down; row++) {
          for (let col = 0; col < ACROSS; col++) {
            const kind = board[row]![col]
            if (kind === undefined) blow(col, row, mix(theme.line, 0.35), ['.'])
            else blow(col, row, colors[kind]!)
          }
        }
        const ghost = { ...piece }
        while (isFree({ ...ghost, y: ghost.y + 1 })) ghost.y++
        for (const { x, y } of ghost.blocks) blow(x + ghost.x, y + ghost.y, mix(colors[piece.kind]!, 0.45))
        for (const { x, y } of piece.blocks) blow(x + piece.x, y + piece.y, colors[piece.kind]!)
        for (const { x, y } of next.blocks) blow(x + next.x, y - 3 - next.y, mix(colors[next.kind]!, 0.6))
        for (const { age, row } of pops)
          print(
            edge,
            ceiling + (down - 1 - row) * cell.height,
            ['* '.repeat((ACROSS * cell.width) / 2)],
            mix(theme.stripes[1]!, 1 - age),
          )
      },
      isOver: false,
      score: 0,
      step: (delta, { isUp, presses }) => {
        for (const pop of pops) pop.age += delta * 2.5
        pops = pops.filter(({ age }) => age < 1)
        for (const press of presses) {
          if (press === 'left' || press === 'right') tryPiece({ ...piece, x: piece.x + (press === 'left' ? -1 : 1) })
          if (press === 'act' || press === 'down') rotate()
          if (press === 'drop') {
            while (tryPiece({ ...piece, y: piece.y + 1 }));
            lock()
            return
          }
        }
        const pace = Math.max(0.09, 0.75 * 0.86 ** Math.floor(lines / 8))
        waiting += delta * (isUp ? 14 : 1)
        if (isFree({ ...piece, y: piece.y + 1 })) {
          if (waiting < pace) return
          waiting = 0
          tryPiece({ ...piece, y: piece.y + 1 })
        } else {
          resting += delta * (isUp ? 4 : 1)
          if (resting > 0.45) lock()
        }
      },
    }
    return round
  },
  title: 'Falling up',
  touch: 'Slide to move, tap to turn, swipe up to let go.',
  touchMode: 'step',
}

function getCell(size: Size): Cell | undefined {
  return CELLS.find((cell) => size.cols >= ACROSS * cell.width && getDown(size, cell) >= LOWEST)
}

function getDown({ rows, top }: Size, { height }: Cell): number {
  return Math.min(HIGHEST, Math.floor((rows - top) / height) - 3)
}

function createRow(): (number | undefined)[] {
  return Array.from({ length: ACROSS }, () => undefined)
}

interface Cell {
  height: number
  lines: string[]
  width: number
}

interface Piece {
  blocks: { x: number; y: number }[]
  kind: number
  size: number
  x: number
  y: number
}
