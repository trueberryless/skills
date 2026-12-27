import { expect, test, type Page } from '@playwright/test'

const getBalloon = async (page: Page) => {
  const box = (await page.locator('[data-balloon]').boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height * 0.45 }
}

async function flick(page: Page, distance: number) {
  const { x, y } = await getBalloon(page)
  await page.mouse.move(x - distance / 2, y)
  await page.mouse.down()
  for (let step = 1; step <= 4; step++) {
    await page.mouse.move(x - distance / 2 + (distance * step) / 4, y)
    await page.clock.runFor(16)
  }
  await page.mouse.up()
}

const countInk = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#balloon')!
    const { data } = canvas
      .getContext('2d')!
      .getImageData(canvas.width * 0.6, canvas.height * 0.3, canvas.width * 0.25, canvas.height * 0.2)
    return data.filter((value, index) => index % 4 === 3 && value > 0).length
  })

test('spinning the balloon again and again never makes it fly away', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  await page.clock.runFor(300)
  const ink = await countInk(page)
  for (let index = 0; index < 8; index++) await flick(page, index % 2 === 0 ? 160 : -160)
  await page.clock.runFor(3000)
  expect(await countInk(page)).toBeGreaterThan(ink * 0.8)
})

test('the balloon can be turned by hand when people ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const getPicture = () => page.locator('#balloon').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  const { x, y } = await getBalloon(page)
  const before = await getPicture()
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 90, y)
  await page.mouse.up()
  const after = await getPicture()
  expect(after).not.toBe(before)
  await page.waitForTimeout(300)
  expect(await getPicture()).toBe(after)
})

for (const [direction, distance] of [
  ['right', 200],
  ['left', -200],
] as const) {
  test(`the balloon keeps moving after many spins to the ${direction}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', ({ message }) => errors.push(message))
    await page.clock.install()
    await page.goto('/')
    await page.clock.runFor(300)
    for (let round = 0; round < 6; round++) {
      await flick(page, distance)
      await flick(page, distance)
      await page.keyboard.press('Shift')
      await page.clock.runFor(4000)
    }
    const getPicture = () => page.locator('#balloon').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
    const before = await getPicture()
    await page.clock.runFor(1000)
    expect(errors).toEqual([])
    expect(await getPicture()).not.toBe(before)
  })
}
