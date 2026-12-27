---
name: atproto-app
description: Plan and scaffold a web app on ATproto (the Atmosphere, the network behind Bluesky) where people sign in with their own account and keep their own data. Use when someone wants to start, bootstrap or structure an ATproto app, client or appview with airspace, asks where their data should live, or wants to turn an existing app into an ATproto app. Covers choosing the kind of app, the stack, the order of work and what "done" means.
license: MIT
metadata:
  title: Start
  summary: Turn an idea into a small app that works, in an order where nothing has to be redone.
---

# Start an ATproto app

An ATproto app doesn't need its own user database. People sign in with an account they already have, and the app reads and writes records in that account's personal data server (PDS). Your job is to get from an idea to a small app that works, in an order where nothing has to be redone.

## 1. Agree on the idea

Find out these four things before writing code. Take them from the request where you can, and ask about the rest in one message:

- Who uses it, and what is the one thing they come to do?
- What does the app store? Name the two to five kinds of things, such as `list` and `task`.
- Who may see each kind: only its owner, a group, or everyone?
- Which domain does the person own? It becomes the namespace of the data and is hard to change later.

If there is no domain yet, build with a placeholder namespace and say clearly that it has to be final before real people store data.

## 2. Choose the kind of app

| The app shows                                      | Build                    | Why                                                        |
| -------------------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| data of the person who is signed in                | a client app             | the browser talks to their PDS, no server needed           |
| data of a few accounts you know by handle or link  | a client app             | public records can be read from any PDS without signing in |
| data of everyone, such as a feed, search or counts | an appview with an index | no PDS can answer a question about the whole network       |

An appview is a server that follows the network, keeps its own index and answers queries from it. Many ideas that sound like one work as a client app at first. Prefer the client app, and add an index only for the page that needs it. `airspace/live` follows one account at a time, so it is no replacement for an index.

These skills cover client apps in depth. When the idea needs an index, say so early and plan it as its own piece, starting from <https://atproto.com/guides/sync>.

## 3. Choose the stack

Keep the stack of an existing project. For a new one, use what the person knows. If they have no preference, use this:

- Nuxt with Nuxt UI and Tailwind for the interface
- [airspace](https://getair.space) as the typed client for the PDS
- Dexie for storage on the device
- Vitest, Playwright and axe for tests

`references/nuxt.md` has the scaffold with every file that is easy to get wrong. With another framework, the same files apply. Only their place in the project changes.

Install the newest stable versions and let the package manager resolve them. Three things need care:

- `@atproto/oauth-client-browser` has to match the peer range of airspace. Its latest release can be too new. Check with `npm view airspace peerDependencies`.
- airspace 0.2.0 needs an override for `@atproto/lex-schema`, or every call to a private space fails with `Invalid lexicon`. `references/nuxt.md` shows it.
- airspace is below 1.0, so read its docs at <https://getair.space/llms.txt> before you rely on an API from memory.

## 4. Build in this order

Each step leaves an app that works.

1. **Interface with data on the device.** The whole app works without an account. Use `offline-sync` for how to store data and `web-interface` for how it should look and behave.
2. **Schemas.** Define the records with `atproto-data`. Use the same shapes on the device, so nothing needs converting later.
3. **Sign-in.** Add it with `atproto-sign-in`. Signing in adds sync. It never locks a feature that worked before.
4. **Sync.** Merge the device with the account, following `offline-sync`.
5. **Release.** Tests, CI, privacy page and publishing the schemas, following `web-release`.

If one of these skills isn't installed, read it at `https://skills.felixs.dev/skills/<name>.md`.

## 5. Keep these promises

They hold for every app, whatever it does:

- The app is useful before anyone signs in.
- Data is private unless the person chose to make it public, and the interface says which one it is.
- No action of the app, a sync or an update makes someone lose what they wrote.
- People can export their data and delete it from the app.
- Everything works with a keyboard, on a small phone and with a slow connection.

## Done

Check each point in the running app, not in the code:

- [ ] A first visit without an account can do the main thing.
- [ ] Signing in keeps what was created before.
- [ ] A change made offline survives a reload and arrives in the account later.
- [ ] The same record edited on two devices keeps both edits when they touched different fields.
- [ ] Signing out and signing in to another account never mixes their data.
- [ ] Lint, type check, tests and build pass.

Report which of these you tested and how. Sign-in and private spaces can be tested without a real account, with the local PDS that `atproto-sign-in` describes. If you didn't, say so plainly and tell the person how to try it.
