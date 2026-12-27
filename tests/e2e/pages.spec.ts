import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const PATHS = [
  '/',
  '/atproto',
  '/privacy',
  '/skills/atproto-app',
  '/skills/atproto-data',
  '/skills/atproto-sign-in',
  '/skills/offline-sync',
  '/skills/web-interface',
  '/skills/web-release',
  '/404',
]

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`in ${colorScheme} mode`, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } })

    for (const path of PATHS) {
      test(`${path} has no accessibility violations`, async ({ page }) => {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(
          violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html.slice(0, 160)).join('\n')}`),
        ).toEqual([])
      })
    }
  })
}

for (const width of [320, 375, 768, 1280]) {
  test(`every page fits a width of ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 720, width })
    for (const path of PATHS) {
      await page.goto(path)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, path).toBeLessThanOrEqual(0)
    }
  })
}

test('every internal link leads somewhere', async ({ page, request }) => {
  const links = new Set<string>()
  for (const path of PATHS) {
    await page.goto(path)
    for (const href of await page
      .locator('a[href^="/"], a[href^="#"]')
      .evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href))) {
      links.add(href)
    }
    for (const id of await page.locator('a[href^="#"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!))) {
      await expect(page.locator(`[id="${id.slice(1)}"]`), `${path} ${id}`).toHaveCount(1)
    }
  }
  for (const link of links) expect((await request.get(link)).status(), link).toBe(200)
})

test('answers unknown addresses with a page and status 404', async ({ page }) => {
  const response = await page.goto('/nothing-here')
  expect(response?.status()).toBe(404)
  await page.getByRole('link', { name: 'Back to the wall' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tools for your next web app')
})
