import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { BUILT_ORIGIN, DEV_ORIGIN } from '../../playwright.config.ts'

const PATHS = [
  '/',
  '/404',
  '/privacy',
  '/prompts/merge-edits',
  '/prompts/private-by-default',
  '/skills',
  '/skills/atproto-app',
  '/skills/atproto-data',
  '/skills/atproto-sign-in',
  '/skills/offline-sync',
  '/skills/web-interface',
  '/skills/web-release',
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

for (const [server, origin] of [
  ['built site', BUILT_ORIGIN],
  ['dev server', DEV_ORIGIN],
] as const) {
  test(`every internal link of the ${server} opens in a browser`, async ({ page, request }) => {
    const links = new Set<string>()
    for (const path of PATHS) {
      await page.goto(`${origin}${path}`)
      const hrefs = await page.locator('a').evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href))
      for (const href of hrefs) {
        const { hash, origin: target, pathname } = new URL(href)
        if (target !== origin) continue
        if (pathname !== path) links.add(pathname)
        else if (hash) await expect(page.locator(`[id="${hash.slice(1)}"]`), href).toHaveCount(1)
      }
    }
    expect(links.size).toBeGreaterThan(20)
    for (const link of links) {
      const response = await request.get(`${origin}${link}`, { headers: { accept: 'text/html,*/*;q=0.8' } })
      expect(response.status(), link).toBe(200)
    }
  })
}

test('answers unknown addresses with a page and status 404', async ({ page }) => {
  const response = await page.goto('/nothing-here')
  expect(response?.status()).toBe(404)
  await page.getByRole('link', { name: 'Back to the start' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build the app you keep thinking about.')
})
