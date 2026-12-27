import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const GAMES = ['Feed the birds', 'Cat hop', 'Kite tail', 'Needle point', 'Pop', 'Falling up']

async function spin(page: Page, directions: number[]) {
  const box = (await page.locator('[data-balloon]').boundingBox())!
  const reach = box.width * 0.4
  const [middle, y] = [box.x + box.width / 2, box.y + box.height * 0.45]
  for (const direction of directions) {
    await page.mouse.move(middle - direction * reach, y)
    await page.mouse.down()
    for (let step = 1; step <= 4; step++) await page.mouse.move(middle + direction * reach * (step / 2 - 1), y)
    await page.mouse.up()
  }
}

const choose = (page: Page, index: number) =>
  page.addInitScript(
    (value) => {
      Math.random = () => value
    },
    (index + 0.5) / GAMES.length,
  )

for (const [index, name] of GAMES.entries()) {
  for (const [device, viewport] of [
    ['desktop', { height: 800, width: 1280 }],
    ['phone', { height: 760, width: 390 }],
  ] as const) {
    test(`three strong spins start ${name} on a ${device}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', ({ message }) => errors.push(message))
      await choose(page, index)
      await page.setViewportSize(viewport)
      await page.goto('/')
      await spin(page, [1, 1, 1])
      const dialog = page.getByRole('dialog', { name })
      await expect(dialog).toBeVisible()
      const { violations } = await new AxeBuilder({ page }).include('.game').analyze()
      expect(violations).toEqual([])

      await dialog.getByRole('button', { name: 'Play' }).click()
      await expect(dialog.getByRole('button', { name: 'Play' })).toBeHidden()
      for (const key of ['ArrowLeft', 'Space', 'ArrowRight', 'ArrowUp', 'Space']) {
        await page.keyboard.press(key)
        await page.waitForTimeout(60)
      }
      await page.mouse.move(viewport.width / 2, 500)
      await page.mouse.down()
      await page.mouse.move(viewport.width / 2 + 60, 480, { steps: 4 })
      await page.mouse.up()

      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Skills' }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Skills')
      expect(errors).toEqual([])
    })
  }
}

test('other spins start nothing', async ({ page }) => {
  await page.goto('/')
  const dialog = page.getByRole('dialog')
  await spin(page, [1, 1, -1, -1])
  await page.waitForTimeout(1300)
  await expect(dialog).toBeHidden()

  await spin(page, [1, 1])
  await page.keyboard.press('Shift')
  await spin(page, [1])
  await page.waitForTimeout(1300)
  await expect(dialog).toBeHidden()
})

test('a lost game can be played again and remembers the best score', async ({ page }) => {
  await choose(page, 3)
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('best-needle', '12'))
  await spin(page, [-1, -1, -1])
  const dialog = page.getByRole('dialog', { name: 'Needle point' })
  await expect(dialog).toContainText('best 12')
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('button', { name: 'Play again' })).toBeVisible({ timeout: 8000 })
  await expect(dialog.getByRole('status')).toHaveText('0 points. Your best is 12.')
  await dialog.getByRole('button', { name: 'Play again' }).click()
  await expect(dialog.getByRole('button', { name: 'Play again' })).toBeHidden()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(dialog.getByRole('button', { name: 'Continue' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Another game' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Back to the website' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  const getPicture = () => page.locator('#balloon').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  const before = await getPicture()
  await expect.poll(getPicture).not.toBe(before)
})

test('the games can be found and played with a finger', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { height: 760, width: 390 } })
  const page = await context.newPage()
  await choose(page, 0)
  await page.goto('/')
  const session = await context.newCDPSession(page)
  const touch = (type: 'touchEnd' | 'touchMove' | 'touchStart', x = 0, y = 0) =>
    session.send('Input.dispatchTouchEvent', { touchPoints: type === 'touchEnd' ? [] : [{ x, y }], type })
  const box = (await page.locator('[data-balloon]').boundingBox())!
  for (let swipe = 0; swipe < 3; swipe++) {
    await touch('touchStart', 110, box.y + 60)
    for (const x of [150, 190, 230, 270]) await touch('touchMove', x, box.y + 60)
    await touch('touchEnd')
  }

  const dialog = page.getByRole('dialog', { name: 'Feed the birds' })
  await expect(dialog).toContainText('Slide your finger to move.')
  await dialog.getByRole('button', { name: 'Play' }).tap()
  await touch('touchStart', 195, 600)
  for (let step = 0; step < 40; step++) {
    await touch('touchMove', 195 + Math.sin(step / 6) * 120, 600)
    await page.waitForTimeout(50)
  }
  await touch('touchEnd')
  await expect(dialog.locator('[data-score]')).not.toHaveText('0')
  await context.close()
})
