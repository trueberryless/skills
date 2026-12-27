import { describe, expect, test } from 'vitest'

import { Spin } from '../../src/scripts/ascii/spin.ts'

const RADIUS = 200

function flick(spin: Spin, distance: number, start = 0, duration = 80) {
  spin.grab(0, start)
  for (let step = 1; step <= 5; step++) spin.move((distance * step) / 5, start + (duration * step) / 5, RADIUS)
  spin.release(start + duration, RADIUS)
}

function run(spin: Spin, seconds: number) {
  for (let step = 0; step < seconds * 60; step++) spin.step(1 / 60)
}

describe('Spin', () => {
  test('sticks to the finger', () => {
    const spin = new Spin()
    const { turn } = spin
    spin.grab(100, 0)
    spin.step(0.1)
    expect(spin.turn).toBe(turn)
    spin.move(100 + RADIUS, 50, RADIUS)
    expect(spin.turn).toBeCloseTo(turn - 1)
  })

  test.each([
    ['right', 100, -1],
    ['left', -100, 1],
  ])('keeps turning to the %s for a long time', (_name, distance, direction) => {
    const spin = new Spin()
    flick(spin, distance)
    expect(spin.speed * direction).toBeCloseTo(6.25)
    run(spin, 3)
    expect(spin.speed * direction).toBeGreaterThan(1)
    run(spin, 20)
    expect(spin.speed * direction).toBeCloseTo(0.28)
  })

  test('gets faster with every quick flick, up to a limit', () => {
    const spin = new Spin()
    flick(spin, 80)
    const first = Math.abs(spin.speed)
    flick(spin, 80, 200)
    expect(Math.abs(spin.speed)).toBeGreaterThan(first * 1.5)
    for (let index = 2; index < 12; index++) flick(spin, 80, index * 200)
    expect(Math.abs(spin.speed)).toBe(14)
    expect(spin.thrill).toBe(1)
  })

  test('counts strong spins in the same direction', () => {
    const spin = new Spin()
    const streaks = [150, 170, 160, 60, 150, -150, -150].map((distance, index) => {
      flick(spin, distance, index * 1000)
      return spin.streak
    })
    expect(streaks).toEqual([1, 2, 3, 0, 1, 1, 2])
    flick(spin, -150, 12_000)
    expect(spin.streak).toBe(1)
  })

  test('turns around when it is flicked the other way', () => {
    const spin = new Spin()
    flick(spin, 100)
    flick(spin, -60, 200)
    expect(spin.speed).toBeCloseTo(3.75)
  })

  test('is not slowed down when the finger lifts a moment later', () => {
    const [quick, late] = [new Spin(), new Spin()]
    for (const [spin, wait] of [
      [quick, 0],
      [late, 33],
    ] as const) {
      spin.grab(0, 0)
      for (let step = 1; step <= 4; step++) spin.move(step * 40, step * 33, RADIUS)
      spin.release(4 * 33 + wait, RADIUS)
    }
    expect(late.speed).toBeCloseTo(quick.speed)
  })

  test('can be caught and held still', () => {
    const spin = new Spin()
    flick(spin, 150)
    spin.grab(0, 500)
    spin.move(1, 510, RADIUS)
    spin.release(2000, RADIUS)
    expect(spin.speed).toBe(0)
  })

  test('keeps spinning when the grip turns into scrolling', () => {
    const spin = new Spin()
    flick(spin, 150)
    const { speed } = spin
    spin.grab(0, 500)
    spin.cancel()
    expect(spin.speed).toBe(speed)
  })

  test('swings back after it was tugged', () => {
    const spin = new Spin()
    spin.grab(0, 0)
    spin.move(300, 400, RADIUS)
    run(spin, 1)
    expect(spin.pull).toBeGreaterThan(0.8)
    spin.release(2000, RADIUS)
    const pulls = Array.from({ length: 60 }, () => {
      spin.step(1 / 60)
      return spin.pull
    })
    expect(Math.min(...pulls)).toBeLessThan(-0.2)
    run(spin, 4)
    expect(Math.abs(spin.pull)).toBeLessThan(0.01)
  })
})
