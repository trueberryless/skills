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
  await expect(page.locator('.card[data-track]:visible')).toHaveCount(4)
  await expect(page.locator('#tray')).toContainText('21 of 27')
  await page
    .getByRole('button', { name: /^All 27/ })
    .first()
    .click()
  await expect(page.locator('.card[data-track]:visible')).toHaveCount(27)
})

test('picks and unpicks everything in the current topic', async ({ page }) => {
  const boxes = page.locator('.card[data-track]:visible').getByRole('checkbox')
  const tray = page.locator('#tray')
  const pickAll = page.getByRole('button', { name: 'Pick all shown prompts', exact: true })
  const unpickAll = page.getByRole('button', { name: 'Unpick all shown prompts' })

  await page.getByRole('button', { name: /^Data/ }).click()
  await pickAll.click()
  for (const box of await boxes.all()) await expect(box).toBeChecked()
  await expect(page.getByRole('status')).toHaveText(/ of 27 tasks picked$/)

  await unpickAll.click()
  for (const box of await boxes.all()) await expect(box).not.toBeChecked()
  const others = await page.locator('.card[data-track]:not([data-track="data"]) input:checked').count()
  expect(others).toBeGreaterThan(0)
  await expect(tray).toContainText(`${others} of 27`)

  await boxes.first().check()
  await expect(pickAll).toBeVisible()
  await pickAll.click()
  await expect(unpickAll).toBeVisible()
  await boxes.first().uncheck()
  await expect(pickAll).toBeVisible()

  await page
    .getByRole('button', { name: /^All 27/ })
    .first()
    .click()
  await pickAll.click()
  await expect(tray).toContainText('27 of 27')
  await unpickAll.click()
  await expect(tray).toContainText('0 of 27')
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
  await expect(page.locator('#builder').getByRole('button', { name: /^Copy/ })).toBeDisabled()
  await page.getByRole('checkbox', { name: 'Pick: Say what is saved, and where' }).check()
  await page.getByRole('checkbox', { name: 'Pick: Rewrite the words' }).check()
  await page.getByRole('checkbox', { name: /^Commit after each task/ }).check()
  await page
    .locator('#builder')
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
  await page.getByRole('radio', { name: 'Existing app' }).check()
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

test('the cat purrs', async ({ page }) => {
  await page.getByRole('button', { name: 'Pet the cat' }).click()
  await expect(page.getByRole('status')).toHaveText('The cat purrs.')
})
