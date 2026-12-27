import { mix } from './balloon.ts'
import { createRandom } from './random.ts'
import { Screen } from './screen.ts'

const SPRITE = [' .-. ', '(   )', ' \\_/ ', '  u  ']
const SIZE = { height: 5, width: 7 }

export function startSky(canvas: HTMLCanvasElement) {
  const balloons = new Map<string, Rising>()
  let leaving = 0
  let last = 0

  const screen = new Screen(canvas, (view, time) => {
    const delta = Math.min(0.1, Math.max(0, time - last))
    last = time
    const { cols, rows, theme } = view
    const slots = createSlots(cols, rows)
    if (leaving > 0) leaving = Math.max(0, leaving - delta)

    for (const [id, balloon] of balloons) {
      const slot = slots[balloon.slot % slots.length]!
      const isGone = leaving > 1.2 || !balloon.isPicked
      const aim = isGone ? -SIZE.height - 2 : slot.row
      if (!isGone && balloon.row < -SIZE.height) balloon.row = rows + 2
      if (view.isStill) balloon.row = aim
      else balloon.row += (aim - balloon.row) * Math.min(1, delta * (isGone ? 0.7 + (balloon.slot % 5) * 0.28 : 3))
      if (!balloon.isPicked && balloon.row <= -SIZE.height) {
        balloons.delete(id)
        continue
      }
      const bob = view.isStill ? 0 : Math.sin(time * 0.9 + balloon.slot * 1.7) * 0.45
      const color = [
        theme.stripes[0],
        theme.stripes[1],
        theme.stripes[4],
        theme.leaf,
        theme.stripes[3],
        theme.stripes[5],
      ][balloon.track]!
      view.print(slot.col, balloon.row + bob, SPRITE, (_char, _x, y) => (y === 3 ? theme.text : color))
      view.print(slot.col + 1, balloon.row + bob + 1, ['|:|'], mix(color, theme.bg, 0.65))
    }
  })

  return {
    launch() {
      leaving = 4.6
      screen.wake()
    },
    show(picked: { id: string; slot: number; track: number }[]) {
      const ids = new Set(picked.map(({ id }) => id))
      for (const [id, balloon] of balloons) balloon.isPicked = ids.has(id)
      for (const { id, slot, track } of picked) {
        if (!balloons.has(id)) balloons.set(id, { isPicked: true, row: screen.rows + 2, slot, track })
      }
      if (screen.isStill) screen.render()
      else screen.wake()
    },
  }
}

function createSlots(cols: number, rows: number): { col: number; row: number }[] {
  const random = createRandom(3)
  const start = cols > 100 ? Math.floor(cols * 0.5) : 0
  const across = Math.max(1, Math.floor((cols - start) / SIZE.width))
  const down = Math.max(1, Math.floor((rows - 1) / SIZE.height))
  const gap = (cols - start) / across
  const slots = Array.from({ length: across * down }, (_, index) => ({
    col: start + Math.floor((index % across) * gap + random() * Math.max(0, gap - 5)),
    order: random(),
    row: Math.min(rows - 5, Math.floor(index / across) * SIZE.height + random() * 1.4),
  }))
  return slots.toSorted((a, b) => a.order - b.order)
}

interface Rising {
  isPicked: boolean
  row: number
  slot: number
  track: number
}
