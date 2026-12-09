---
'@inlay-ts/core': minor
'@inlay-ts/ember': minor
'@inlay-ts/test-support': minor
---

The kind registry: `createDoc`, `openDoc`, `KindError` and `CapabilityError`, with the kind and
the version in the map `inlay:meta` (ADR 0004). Selection and view presence: `setSelection`,
`selections`, `setView` and `views`. `<PresenceRing>` shows who selects a record or a field,
and `PresenceRingHarness` reads it. `MemoryMap` and `MemoryAwareness` are a map and an awareness
in memory, with no CRDT engine.
