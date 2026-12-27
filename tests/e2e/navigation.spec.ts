import { expect, test, type Page } from '@playwright/test'

const GAP = 96

const getTop = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((element) => Math.round(element.getBoundingClientRect().top))

for (const [device, viewport] of [
  ['desktop', { height: 900, width: 1440 }],
  ['phone', { height: 844, width: 390 }],
] as const) {
  test(`every anchor lands right on its heading on a ${device}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    for (const id of ['prompts', 'build', 'skills']) {
      await page.goto('/privacy')
      await page.goto(`/#${id}`)
      await expect.poll(() => getTop(page, id), id).toBe(GAP)
    }
    await page.goto('/skills/offline-sync')
    await page.locator('.header').getByRole('link', { name: 'Prompts' }).click()
    await expect.poll(() => getTop(page, 'prompts')).toBe(GAP)
  })
}

test('leads from a prompt to its topic', async ({ page }) => {
  await page.goto('/prompts/merge-edits')
  await page.locator('header').getByRole('link', { exact: true, name: 'sync' }).click()
  await expect(page).toHaveURL('/?topic=sync#prompts')
  await expect(page.locator('.card[data-track]:visible')).toHaveCount(4)
  await expect(page.getByRole('button', { name: /^Sync/ })).toHaveAttribute('aria-pressed', 'true')
})

test('keeps the topic in the address', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /^Data/ }).click()
  await expect(page).toHaveURL('/?topic=data')
  await page.reload()
  await expect(page.locator('.card[data-track]:visible')).toHaveCount(4)
  await page.getByRole('link', { exact: true, name: 'Data' }).first().click()
  await expect.poll(() => getTop(page, 'prompts')).toBe(GAP)
})

test('leads from every page to the skills and back', async ({ page }) => {
  await page.goto('/prompts/merge-edits')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Skills' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Skills')
  await page.getByRole('main').getByRole('link', { name: 'Offline sync' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Offline sync')
  await page.getByRole('main').getByRole('link', { exact: true, name: 'skills' }).click()
  await expect(page).toHaveURL('/skills')
})
