# skills

Skills and prompts for building web apps with care. The first group helps you build an app on [ATproto](https://atproto.com), where people sign in with their own account and keep their own data.

Read them at [skills.felixs.dev](https://skills.felixs.dev), or use them in one of these ways.

## Copy a prompt

Open [skills.felixs.dev](https://skills.felixs.dev) and copy the prompt for one task. Or pick several, choose what your agent may do on its own, and copy them as one prompt. Nothing to install.

## Install the skills

With the [`skills`](https://npmx.dev/package/skills) CLI, for most agents:

```sh
npx skills add trueberryless/skills
```

In Claude Code:

```sh
/plugin marketplace add trueberryless/skills
/plugin install atproto@trueberryless
```

## The ATproto group

| Skill                                                | Helps with                                                       |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| [`atproto-app`](skills/atproto-app/SKILL.md)         | Choosing what to build, the scaffold and the order of work       |
| [`atproto-data`](skills/atproto-data/SKILL.md)       | Lexicons, private and public data, publishing schemas            |
| [`atproto-sign-in`](skills/atproto-sign-in/SKILL.md) | OAuth, permissions with a fallback, sessions, switching accounts |
| [`offline-sync`](skills/offline-sync/SKILL.md)       | Saving on the device first and merging without losing anything   |
| [`web-interface`](skills/web-interface/SKILL.md)     | Layout, accessibility, small screens, loading states and wording |
| [`web-release`](skills/web-release/SKILL.md)         | Tests, CI, offline updates, privacy page and the last checks     |

Private spaces on ATproto and airspace are both young. If something here no longer matches them, please [open an issue](https://github.com/trueberryless/skills/issues).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Licensed under the MIT license, Copyright © trueberryless.

See [LICENSE](LICENSE) for more information.
