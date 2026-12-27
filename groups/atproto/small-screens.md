---
title: Make it work at 320 pixels
track: interface
skill: web-interface
effort: small
result: One thumb is enough
summary: Most people will open it on a phone, in a hurry, with one hand.
fits: [new, existing]
sources:
  - { label: 'Reflow', url: 'https://www.w3.org/WAI/WCAG22/Understanding/reflow' }
  - { label: 'Target size', url: 'https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum' }
---

Make every page work on a small phone.

1. Open each page at 320, 375 and 768 pixels. Nothing may scroll sideways unless it is meant to.
2. Put the two to four main places into a bar at the bottom on phones.
3. Targets are at least 24 pixels, and about 44 for anything used often.
4. Text in inputs is at least 16 pixels, or iOS zooms in.
5. Respect the safe areas, and use `dvh` for full-height layouts.
6. Whatever appears on hover is also reachable by touch.

Add a test that opens every page at 320 pixels and fails if it is wider than the screen.
