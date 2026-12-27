# Contributing

Thank you for helping. A correction from a real project is worth more than a new page.

## Setup

Requires Node 24.15+ and pnpm.

```sh
pnpm install
pnpm dev
```

Before you open a pull request, run:

```sh
pnpm check:all
pnpm test:e2e
```

`check:all` runs formatting, lint, type check, knip, the skill checks and the unit tests. `test:e2e` builds the site and tests it in Chromium. Run `pnpm exec playwright install chromium` once first.

## Where things are

- `skills/<name>/SKILL.md` is a skill in the [Agent Skills](https://agentskills.io/specification) format. Longer material goes into `references/`, code to copy into `assets/`.
- `groups/<name>/<id>.md` is a prompt: one task that an agent can finish and prove. `skill` names the knowledge behind it. With `ask`, the prompt is not picked by default, and the agent explains it and waits for an answer.
- `groups/<name>.md` lists the prompts, tracks and skills of a group in their order. A skill can be in several groups.
- `.claude-plugin/marketplace.json` is generated. Run `pnpm skills:build` after changing a group.
- `src/` is the website. It reads the skills and groups, so a change there shows up on every page, in `llms.txt` and in the install index.
- `lib/compose.ts` turns the picked prompts and options into one prompt, for the website and for `<group>.md`.
- `src/scripts/ascii/` draws the balloon, the sky and the meadow. Everything there is decoration, so it stays hidden from screen readers, and it stops with the pause button and with reduced motion.

## Changing a prompt or skill

- Write down what an agent gets wrong without it. Leave out what it already knows.
- Check every technical claim against the current docs or source, and link it in the pull request.
- Try it by building something small. Say in the pull request what you built.
- Code in `assets/` has unit tests in `tests/unit`.
- Use short sentences and plain words.
