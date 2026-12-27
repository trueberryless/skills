import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://skills.felixs.dev',
  build: { format: 'file', inlineStylesheets: 'never' },
  compressHTML: true,
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: {
      defaultColor: false,
      themes: { dark: 'github-dark-high-contrast', light: 'github-light-high-contrast' },
    },
  },
  trailingSlash: 'never',
  vite: { build: { assetsInlineLimit: 0 } },
})
