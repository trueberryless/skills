import { expect, test, type Page } from '@playwright/test'

const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText())
const getOpacity = (page: Page, tool: string) =>
  page.locator(`tool-wall li[data-tool="${tool}"] .gone`).evaluate((element) => getComputedStyle(element).opacity)

test('copies the whole prompt and empties the wall', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Copy the whole prompt' }).click()
  await expect(page.getByRole('status')).toHaveText('Copied')
  const text = await readClipboard(page)
  expect(text).toMatch(/^You are helping someone build/)
  expect(text).toContain('## Release a web app')
  await expect(page.getByText('You took everything.')).toBeVisible()
  await expect.poll(() => getOpacity(page, 'offline-sync')).toBe('1')
})

test('a copied tool stays borrowed until it is put back', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Copy the Sign-in skill' }).click()
  await expect(page.getByRole('status')).toHaveText('Copied')
  expect(await readClipboard(page)).toContain('# Sign in with an Atmosphere account')
  await expect(page.getByText('You borrowed 1 of 6 tools.')).toBeVisible()

  await page.reload()
  await expect.poll(() => getOpacity(page, 'atproto-sign-in')).toBe('1')
  expect(await getOpacity(page, 'web-release')).toBe('0')

  await page.getByRole('button', { name: 'Put everything back' }).click()
  await expect.poll(() => getOpacity(page, 'atproto-sign-in')).toBe('0')
  await expect(page.getByRole('button', { name: 'Put everything back' })).toBeHidden()
})

test('the wall works with the keyboard', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Copy the Start skill' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText('Copied')
  await page.keyboard.press('Tab')
  await expect(page.locator('tool-wall').getByRole('link', { name: 'Start' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/skills\/atproto-app$/)
})

test('the lamp cord switches the theme and the choice stays', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await page.getByRole('button', { name: /lamp cord/ }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('the bubble leans with the pointer and settles in the middle', async ({ page }) => {
  await page.goto('/')
  const [wall, bubble] = [page.locator('tool-wall'), page.locator('.bubble')]
  await wall.scrollIntoViewIfNeeded()
  const getOffset = async () => {
    const [a, b] = [(await wall.boundingBox())!, (await bubble.boundingBox())!]
    return b.x + b.width / 2 - (a.x + a.width / 2)
  }
  const box = (await wall.boundingBox())!
  await page.mouse.move(box.x + box.width - 5, box.y + 200)
  await expect.poll(getOffset).toBeLessThan(-8)
  await page.mouse.move(2, 2)
  await expect.poll(async () => Math.abs(await getOffset())).toBeLessThan(0.6)
})

test('phones get a card for every tool instead of the wall', async ({ page }) => {
  await page.setViewportSize({ height: 740, width: 375 })
  await page.goto('/')
  await expect(page.locator('tool-wall')).toBeHidden()
  await expect(page.locator('.skills .card')).toHaveCount(6)
  await page.getByRole('button', { name: 'Copy Release' }).click()
  await expect(page.getByRole('status')).toHaveText('Copied')
})

for (const [hour, isMorning, isNight] of [
  [8, true, false],
  [14, false, false],
  [23, false, true],
] as const) {
  test(`knows that it is ${hour}:00`, async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 5, 1, hour) })
    await page.goto('/')
    await expect(page.locator('.steam')).toHaveCSS('display', isMorning ? 'flex' : 'none')
    await expect(page.getByText("It's late.")).toHaveCount(isNight ? 1 : 0)
  })
}
