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

test('the header is solid when people ask for less transparency', async ({ page }) => {
  const session = await page.context().newCDPSession(page)
  const getAlpha = () =>
    page.locator('.header').evaluate((header) => {
      const context = new OffscreenCanvas(1, 1).getContext('2d')!
      context.fillStyle = getComputedStyle(header).backgroundColor
      context.fillRect(0, 0, 1, 1)
      return context.getImageData(0, 0, 1, 1).data[3]
    })
  await page.goto('/')
  await page.evaluate(() => window.scrollTo(0, 600))
  await expect.poll(getAlpha).toBeGreaterThan(200)
  expect(await getAlpha()).toBeLessThan(255)
  await session.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  })
  await expect.poll(getAlpha).toBe(255)
  await expect(page.locator('.header')).toHaveCSS('backdrop-filter', 'none')
})

for (const [motion, isFading] of [
  ['no-preference', true],
  ['reduce', false],
] as const) {
  test(`every way to navigate ${isFading ? 'fades' : 'is instant'} with motion set to ${motion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion })
    await page.addInitScript(() => {
      const start = document.startViewTransition.bind(document)
      const state = window as unknown as { fades: number }
      state.fades = 0
      document.startViewTransition = (update) => {
        state.fades++
        return start(update)
      }
      window.addEventListener('pagereveal', ({ viewTransition }) => {
        if (viewTransition) state.fades++
      })
    })
    const takeFades = () =>
      page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const state = window as unknown as { fades: number }
        const { fades } = state
        state.fades = 0
        return fades
      })
    const expected = isFading ? 1 : 0
    const main = page.getByRole('navigation', { name: 'Main' })

    await page.goto('/')
    await takeFades()
    await main.getByRole('link', { name: 'Prompts' }).click()
    await expect.poll(() => getTop(page, 'prompts')).toBe(GAP)
    expect(await takeFades(), 'to a section').toBe(expected)

    await page.goBack()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    expect(await takeFades(), 'back').toBe(expected)

    await main.getByRole('link', { name: 'Skills' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Skills')
    expect(await takeFades(), 'to a page').toBe(expected)

    await main.getByRole('link', { name: 'Prompts' }).click()
    await expect.poll(() => getTop(page, 'prompts')).toBe(GAP)
    expect(await takeFades(), 'to a section of another page').toBe(expected)
  })
}

test('the filters join the header while the list scrolls by', async ({ page }) => {
  await page.setViewportSize({ height: 900, width: 1440 })
  await page.goto('/')
  const filters = page.getByRole('group', { name: 'Filter the prompts' })
  const scrollTo = (selector: string, block: ScrollLogicalPosition) =>
    page.locator(selector).evaluate((element, position) => element.scrollIntoView({ block: position }), block)
  await expect(filters).not.toHaveAttribute('data-dock')

  await scrollTo('.card:nth-child(12)', 'center')
  await expect(filters).toHaveAttribute('data-dock', 'flush')
  const [bar, header] = [await filters.boundingBox(), await page.locator('.header').boundingBox()]
  expect(bar!.y).toBe(header!.y + header!.height - 1)

  const getCurve = () =>
    filters.evaluate(({ style }) => [style.getPropertyValue('--outwards'), style.getPropertyValue('--inwards')])
  expect(await getCurve()).toEqual(['12px', '0px'])

  await scrollTo('#build', 'start')
  await expect(filters).toHaveAttribute('data-dock', 'leaving')
  expect(await getCurve()).toEqual(['0px', '12px'])

  await page.setViewportSize({ height: 844, width: 390 })
  await expect(filters).not.toHaveAttribute('data-dock')
})
