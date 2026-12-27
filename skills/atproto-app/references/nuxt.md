# Scaffold with Nuxt

These are the files that are easy to get wrong. Everything else is ordinary Nuxt. The versions are the ones this was tested with, together with airspace 0.2.0 and Nuxt 4.7. Prefer newer ones and run the checks.

## Install

```sh
pnpm add nuxt @nuxt/ui tailwindcss airspace @atproto/oauth-client-browser@^0.5.7 dexie @fontsource-variable/inter
pnpm add -D @iconify-json/lucide typescript@^5.9.3 vue-tsc vitest @playwright/test @axe-core/playwright
```

airspace 0.2.0 ends up with two copies of `@atproto/lex-schema`. Every call to a private space then fails with `Invalid lexicon`, while public records keep working. Force one copy:

```yaml
# pnpm-workspace.yaml
overrides:
  '@atproto/lex-schema': ^0.4.0
```

With npm, use `overrides` in `package.json`. When airspace has a newer version, check whether this is still needed: remove it, install, and call `manage.ensure()` against a PDS.

## Files

```
app/app.vue
app/plugins/account.client.ts          sign-in and session, browser only
app/composables/                        one file per topic
app/utils/{db,merge,tid}.ts             storage and merging, see offline-sync
i18n/en.json                            every text of the interface
server/routes/oauth-client-metadata.json.get.ts
shared/atproto/{lexicons,collections,oauth}.ts
tests/{unit,e2e}/
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
  devServer: { host: '127.0.0.1' },
  ui: { fonts: false },
  icon: { clientBundle: { scan: true } },
  app: { head: { htmlAttrs: { lang: 'en' }, title: 'Garden' } },
  typescript: { tsConfig: { compilerOptions: { noUncheckedIndexedAccess: true } } },
})
```

- `devServer.host` matters for sign-in, which doesn't work on `localhost`.
- `icon.clientBundle.scan` puts the used icons into the app, so they also show offline.
- `ui.fonts: false` stops the module from loading fonts elsewhere. The font comes from the installed package.

```css
/* app/assets/css/main.css */
@import 'tailwindcss';
@import '@nuxt/ui';
@import '@fontsource-variable/inter';

@theme static {
  --font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif;
}

.dark {
  --ui-bg: #000;
}
```

White text on Nuxt UI's default green button has too little contrast in light mode. Choose a `primary` color whose shade 500 has a contrast of at least 4.5:1 to white, and let axe confirm it.

```json
// tsconfig.json, needed for `nuxt typecheck`
{
  "files": [],
  "references": [
    { "path": "./.nuxt/tsconfig.app.json" },
    { "path": "./.nuxt/tsconfig.server.json" },
    { "path": "./.nuxt/tsconfig.shared.json" },
    { "path": "./.nuxt/tsconfig.node.json" }
  ]
}
```

```ts
// server/routes/oauth-client-metadata.json.get.ts
import { clientMetadata } from 'airspace/oauth/metadata'

import { clientMetadataOptions } from '../../shared/atproto/oauth'

export default defineEventHandler((event) =>
  clientMetadata(clientMetadataOptions(getRequestURL(event, { xForwardedHost: true, xForwardedProto: true }).origin)),
)
```

## Rendering

The server doesn't know who is signed in or what is on the device. Render the same first view on both sides, and load the account and the database after mounting. Reading `localStorage` earlier gives a hydration mismatch and a jump.

Keep inputs disabled until the app has mounted. What someone types before that is lost, and a sign-in then starts with an empty handle.

Keep the airspace client, the OAuth client and the database in module variables that only browser code sets. Use `useState` for what the interface shows.
