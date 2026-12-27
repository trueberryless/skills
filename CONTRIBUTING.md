# Contributing

Thank you for helping. A correction from a real project is worth more than a new page.

## Setup

Requires Node 24.15+ and pnpm.

```sh
pnpm install
pnpm check:all
```

## Where things are

- `skills/<name>/SKILL.md` is a skill in the [Agent Skills](https://agentskills.io/specification) format. Longer material goes into `references/`, code to copy into `assets/`.
- `groups/<name>.md` lists the skills of a group and holds the opening of its prompt. A skill can be in several groups.
- `.claude-plugin/marketplace.json` is generated. Run `pnpm skills:build` after changing a group.

## Changing a skill

- Write down what an agent gets wrong without it. Leave out what it already knows.
- Check every technical claim against the current docs or source, and link it in the pull request.
- Try it by building something small. Say in the pull request what you built.
- Code in `assets/` has unit tests in `tests/unit`.
- Use short sentences and plain words.
