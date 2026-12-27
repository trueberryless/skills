import type { Theme } from '../ascii/screen.ts'

const SCORE_HEIGHT = 64

export const BALLOON = [' .-. ', '(|:|)', ' \\_/ ', '  u  ']

export function approach(value: number, target: number, step: number): number {
  return value + Math.max(-step, Math.min(step, target - value))
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** Larger screens get larger characters, so that a game never looks lost on them. */
export function getSize(width: number, height: number, cell: { height: number; width: number }): Size {
  const scale = clamp(Math.min(width / 850, height / 600), 1, 3)
  return {
    cols: Math.round(width / cell.width / scale),
    rows: Math.round(height / cell.height / scale),
    top: Math.ceil(SCORE_HEIGHT / cell.height / scale),
  }
}

export function hasRoom(size: Size, cols: number, rows: number): boolean {
  return size.cols >= cols && size.rows >= rows
}

export interface Game {
  /** Whether the game can be played on a screen of this size. */
  fits: (size: Size) => boolean
  id: string
  keys: string
  start: (size: Size, random: () => number) => Round
  title: string
  touch: string
  /** What a finger or the mouse does. */
  touchMode: 'aim' | 'step' | 'swipe' | 'tap'
}

export interface Input {
  /** The column a finger or the mouse points at. */
  aim: number | undefined
  /** -1, 0 or 1 while a key is held. */
  dx: number
  isUp: boolean
  presses: Press[]
}

export interface Pen extends Size {
  mix: (color: string, amount: number) => string
  print: (col: number, row: number, lines: readonly string[], color: string) => void
  theme: Theme
}

export type Press = 'act' | 'down' | 'drop' | 'left' | 'right' | 'up'

export interface Round {
  draw: (pen: Pen) => void
  hearts?: number
  isOver: boolean
  score: number
  step: (delta: number, input: Input) => void
}

export interface Size {
  cols: number
  rows: number
  /** How many rows at the top the score covers. */
  top: number
}
