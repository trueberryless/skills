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
