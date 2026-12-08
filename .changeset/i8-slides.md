---
'@inlay-ts/core': minor
'@inlay-ts/ember': minor
'@inlay-ts/test-support': minor
---

Slides: `slideField(id)` gives the Tiptap field `slide:<id>` of a slide. `<Slides>` shows the
ranked slide records, moves a slide with Alt+ArrowUp and Alt+ArrowDown, gives the body block the
field of the current slide, and follows the slide of a different person. `FollowMachine` is the
Switchyard statechart of follow mode (ADR 0002), with the states `idle` and `following`.
`SlidesHarness` reads the deck.
