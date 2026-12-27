import { defineConfig, devices } from '@playwright/test'

const BUILT_PORT = 4180
const DEV_PORT = 4181

export const BUILT_ORIGIN = `http://127.0.0.1:${BUILT_PORT}`
export const DEV_ORIGIN = `http://127.0.0.1:${DEV_PORT}`

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 20_000,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: BUILT_ORIGIN,
    permissions: ['clipboard-read', 'clipboard-write'],
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },
  webServer: [
    { command: `pnpm preview --port ${BUILT_PORT} --ignore-lock`, url: BUILT_ORIGIN },
    { command: `pnpm dev --port ${DEV_PORT} --ignore-lock`, url: DEV_ORIGIN },
  ],
})
