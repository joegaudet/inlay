---
'@inlay-ts/ember': patch
'@inlay-ts/test-support': minor
---

`<Slides>` writes its first slide after a microtask, so two decks that see each other can render
together. New `DemoHarness` for the demo pages of the guide.
