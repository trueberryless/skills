---
title: Open it up to everyone
track: interface
skill: web-interface
effort: medium
result: Works by keyboard, by ear and by eye
summary: Someone you know needs this. Maybe you will.
fits: [new, existing]
sources:
  - { label: 'WCAG 2.2', url: 'https://www.w3.org/WAI/WCAG22/quickref/' }
  - { label: 'axe for Playwright', url: 'https://playwright.dev/docs/accessibility-testing' }
---

Make this app accessible. Follow https://skills.felixs.dev/files/web-interface/references/accessibility.md.

1. Add axe to the end-to-end tests, for every page and dialog, in both themes. Fix everything serious.
2. Do the main task with the keyboard only. Focus is always visible, follows the layout and comes back after a dialog closes.
3. Use real elements: buttons, links, labels, headings in order. Every control has a name.
4. Check contrast in both themes, including muted text, borders with a meaning and every accent people can choose.
5. Respect reduced motion. Anything that moves by itself for more than five seconds can be paused.
6. Dragging has an alternative with buttons.

Automated tests find only a part of it. Tell me what a person should still try with a screen reader.
