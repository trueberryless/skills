import { expect, test } from '@playwright/test'

test('nothing moves when the address bar slides away', async ({ page }) => {
  const session = await page.context().newCDPSession(page)
  const getPlaces = () =>
    page.evaluate(() =>
      ['.hero canvas', '.hero-text', '#prompts', '#build', '.footer'].map((selector) => {
        const { height, top } = document.querySelector(selector)!.getBoundingClientRect()
        return { height, selector, top: top + window.scrollY }
      }),
    )
  await page.setViewportSize({ height: 732, width: 390 })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const places = await getPlaces()

  await session.send('Emulation.setSmallViewportHeightDifferenceOverride', { difference: 56 })
  const getHeights = () =>
    page.evaluate(() =>
      ['100svh', '100dvh'].map((height) => {
        const probe = document.createElement('div')
        probe.style.cssText = `position: fixed; height: ${height}`
        document.body.append(probe)
        const { offsetHeight } = probe
        probe.remove()
        return offsetHeight
      }),
    )
  await expect.poll(getHeights).toEqual([732, 788])
  expect(await getPlaces()).toEqual(places)
})

test('the header fits on small phones', async ({ page }) => {
  await page.goto('/')
  for (const width of [320, 344, 360, 368, 375, 390]) {
    await page.setViewportSize({ height: 640, width })
    for (const control of await page.locator('.header :is(a, button):visible').all()) {
      const box = (await control.boundingBox())!
      expect(box.x, `${width}px`).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, `${width}px`).toBeLessThanOrEqual(width)
    }
    expect((await page.locator('.header button').boundingBox())!.width, `${width}px`).toBe(44)
  }
})

test('the balloon never flies behind the text', async ({ page }) => {
  await page.clock.install()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize({ height: 760, width: 390 })
  await page.goto('/')
  const countInk = (area: 'above' | 'text') =>
    page.evaluate((name) => {
      const canvas = document.querySelector<HTMLCanvasElement>('#balloon')!
      const ratio = canvas.width / canvas.clientWidth
      const { bottom, top } = document.querySelector('.hero-text')!.getBoundingClientRect()
      const [from, to] = name === 'text' ? [top, bottom] : [200, top]
      const { data } = canvas
        .getContext('2d')!
        .getImageData(0, Math.round(from * ratio), canvas.width, Math.round((to - from) * ratio))
      return data.filter((value, index) => index % 4 === 3 && value > 0).length
    }, area)

  await page.clock.runFor(500)
  const resting = await countInk('above')
  expect(resting).toBeGreaterThan(0)
  for (let click = 0; click < 5; click++) await page.locator('[data-balloon]').click()

  const seen: number[] = []
  for (let step = 0; step < 48; step++) {
    await page.clock.runFor(250)
    expect(await countInk('text'), `after ${(step + 1) / 4}s`).toBe(0)
    seen.push(await countInk('above'))
  }
  expect(Math.min(...seen)).toBeLessThan(resting / 2)
  expect(seen.at(-1)).toBeGreaterThan(resting / 2)
})
