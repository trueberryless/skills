import { readFileSync } from 'node:fs'

import { expect, test } from '@playwright/test'

const [, policy] = /^Content-Security-Policy = "(.+)"$/m.exec(readFileSync('netlify.toml', 'utf8'))!

test('works with the security policy of the deployed site', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.route('**/*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ headers: { ...response.headers(), 'content-security-policy': policy! }, response })
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Copy the whole prompt' }).click()
  await expect(page.getByRole('status')).toHaveText('Copied')
  await page.goto('/skills/offline-sync')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(errors).toEqual([])
})
