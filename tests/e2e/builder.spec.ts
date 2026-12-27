import { expect, test, type Page } from '@playwright/test'

const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText())

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Your prompt' })).toContainText('## How we work')
})

test('copies one prompt from its card', async ({ page }) => {
  await page.getByRole('button', { name: 'Copy: Save on the device first' }).click()
  await expect(page.getByRole('status')).toHaveText('Copied')
  expect(await readClipboard(page)).toMatch(/^# Save on the device first/)
})

test('filters the prompts without changing what is picked', async ({ page }) => {
  await page.getByRole('button', { name: /^Sync/ }).click()
  await expect(page.locator('.card:visible')).toHaveCount(4)
  await expect(page.locator('#tray')).toContainText('21 of 27')
  await page
    .getByRole('button', { name: /^All 27/ })
    .first()
    .click()
  await expect(page.locator('.card:visible')).toHaveCount(27)
})

test('leaves the ones to ask about for the person to pick', async ({ page }) => {
  const box = page.getByRole('checkbox', { name: 'Pick: Give it a look of its own' })
  await expect(box).not.toBeChecked()
  await box.check()
  const preview = page.getByRole('region', { name: 'Your prompt' })
  await expect(preview).toContainText('Ask me first. It changes how everything looks'.replace('first.', 'first.**'))
  await expect(preview).toContainText('Task 1 of 22')
})

test('copies exactly the picked tasks and the chosen rules', async ({ page }) => {
  await page.getByRole('button', { exact: true, name: 'None' }).click()
  await expect(page.locator('#build').getByRole('button', { name: /^Copy/ })).toBeDisabled()
  await page.getByRole('checkbox', { name: 'Pick: Say what is saved, and where' }).check()
  await page.getByRole('checkbox', { name: 'Pick: Rewrite the words' }).check()
  await page.getByRole('checkbox', { name: /^Commit after each task/ }).check()
  await page
    .locator('#build')
    .getByRole('button', { name: /^Copy 2 tasks/ })
    .click()
  await expect(page.getByRole('status')).toHaveText('Copied')
  const text = await readClipboard(page)
  expect(text).toContain('## Task 1 of 2: Say what is saved, and where')
  expect(text).toContain('## Task 2 of 2: Rewrite the words')
  expect(text).toContain('Commit after each task')
  expect(text).toBe(await page.getByRole('region', { name: 'Your prompt' }).textContent())
})

test('suggests other tasks for an app that exists', async ({ page }) => {
  await page.getByRole('radio', { name: 'App I already have' }).check()
  await expect(page.getByRole('checkbox', { name: 'Pick: Set up the project once, properly' })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Pick: Change a schema without breaking anyone' })).toBeChecked()
  await expect(page.getByRole('region', { name: 'Your prompt' })).toContainText('This app exists already.')
})

test('remembers the choice, also when it is made on another page', async ({ page }) => {
  await page.getByRole('button', { exact: true, name: 'None' }).click()
  await page.goto('/prompts/go-live')
  const button = page.getByRole('button', { name: 'Add to your prompt' })
  await button.click()
  await expect(page.getByRole('button', { name: 'In your prompt' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/')
  await expect(page.locator('#tray')).toContainText('1 of 27')
  await expect(page.getByRole('checkbox', { name: 'Pick: Go live without holding your breath' })).toBeChecked()
})

test('switches between day and night and remembers it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.reload()
  await page.getByRole('button', { name: 'Switch between day and night' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('stops every animation with one button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const hash = () =>
    page.locator('#balloon').evaluate((element: HTMLCanvasElement) => {
      const { data } = element.getContext('2d')!.getImageData(0, 0, element.width, element.height)
      return data.reduce((sum, value, index) => (sum + value * ((index % 997) + 1)) % 1_000_000_007, 0)
    })
  const first = await hash()
  await expect.poll(hash).not.toBe(first)

  await page.getByRole('button', { name: 'pause' }).first().click()
  await expect(page.getByRole('button', { name: 'play' })).toHaveCount(2)
  await page.waitForTimeout(150)
  const still = await hash()
  await page.waitForTimeout(400)
  expect(await hash()).toBe(still)
})

test('the cat purrs', async ({ page }) => {
  await page.getByRole('button', { name: 'Pet the cat' }).click()
  await expect(page.getByRole('status')).toHaveText('The cat purrs.')
})
