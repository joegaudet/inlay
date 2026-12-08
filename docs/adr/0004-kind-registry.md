# 0004: The kind registry on structural types

Status: proposed (2026-12-08). Work item I4. The number 0003 is kept for the relay ADR of the
demo plan.

## Context

FR-1 of the PRD "Co-edited Document Types" says that `createDoc(handle, kind)` writes the kind
into `inlay:meta`, and that `openDoc(handle, kind)` throws a `KindError` for a different kind
and a `CapabilityError` when the engine does not have the capability of the kind. ADR 0001 says
that `@inlay-ts/core` has no runtime dependency. The `CapabilityError` class and the
`EngineCapabilities` type are in `@dovetail-ts/crdt`. Dovetail 1.x has no `code` capability: it
comes with `DocHandle.text` in Dovetail 2.0 (work item D4).

## Decisions

- `createDoc` and `openDoc` take a structural `KindHandle`: `engine.name`,
  `engine.capabilities` and `map(name)`. A Dovetail `DocHandle` fits it with no import.
- The kind reads a capability by name from `engine.capabilities`. A capability that is absent,
  as `code` on Dovetail 1.x, is false. So on Dovetail 1.x each engine refuses `code`, and
  Automerge refuses `slides` (no `tiptap`).
- `@inlay-ts/core` has its own `CapabilityError`, with the name `CapabilityError` and the fields
  `engine` and `capability`, as the Dovetail class. `instanceof` with the Dovetail class does not
  match it. Code checks `error.name` or the Inlay class.
- `inlay:meta` has the keys `kind` and `version` (`KIND_VERSION`, now 1). `openDoc` refuses a
  document with no kind, a different kind or a newer version, with a `KindError`. `createDoc`
  refuses a document that has a different kind. On a document of the same kind, `createDoc`
  writes nothing and acts as `openDoc`, so it never lowers the version (review fix 8,
  2026-12-08).
- `openDoc` gives the model of the kind from one table in `kinds.ts`. In I4 each record kind
  gives the `Records` of the map `records:<kind>`, and `code` gives the handle. The work item of
  each kind changes its model in that table. Since the review fixes of 2026-12-08 (fix 7), the
  table matches the bindings: `board` gives the map `records:board` for `board()` of
  `@inlay-ts/lattice` (a card has no parent and can have a number rank), and `form` gives the
  map `answers` for `formAnswers` of `@inlay-ts/formwright`.
- Presence is two awareness fields: `selection` (`{ kind, ids }` or `{ field }`) and `view` (any
  JSON value that the kind checks). `selections` and `views` read only the remote clients with a
  valid user, and a color that is not a hex color is gray.
- `@inlay-ts/core` has `MemoryMap` and `MemoryAwareness`: a `RecordMap` and an awareness in
  memory. The tests, the stories and the guide samples of the components use them, because
  `test-app` and `docs-app` have no Dovetail engine. They are in `core`, not in
  `@inlay-ts/test-support`, because the lint rule `ember/no-test-support-import` refuses a
  `test-support` import in the stories.

## Alternatives

- **Import `CapabilityError` from `@dovetail-ts/crdt`.** `core` gets a runtime dependency, which
  ADR 0001 refuses.
- **A peer dependency on `@dovetail-ts/crdt`.** Each app has Dovetail, but the core still loads
  Dovetail code for one error class.

## Consequences

- An app that catches the Dovetail `CapabilityError` with `instanceof` does not catch the Inlay
  one. The guide says to check `error.name`.
- Dovetail 2.0 added `code` (Yjs only). Since 2026-12-08 Inlay uses the 2.0 engines, and
  `createDoc(handle, 'code')` works on Yjs with no change here. Loro and Automerge refuse it.
