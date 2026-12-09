---
'@inlay-ts/formwright': minor
---

`formAnswers(map, { origin, write })` gives co-edited form answers for Formwright: a plain object
of the answers for `@model`, and an adapter for `@adapter` that writes each field to its key of
the map. Remote changes go into the object. `focusField` writes the field that a person edits to
presence.
