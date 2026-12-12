# @inlay-ts/conformance

## 0.2.0

### Patch Changes

- @inlay-ts/core@0.2.0

## 0.1.0

### Minor Changes

- bad670f: `@inlay-ts/core` gives records with a string rank on a structural `RecordMap`: `records(map)`
  with `put`, `patch`, `move`, `remove`, `children` and `parentOf`, and `rankBetween` and
  `compareRanks`. A record with a deleted parent shows under the root, and a parent loop breaks at
  its smallest id (ADR 0001). `@inlay-ts/conformance` gives `pipe`, `sync` and `REMOTE`, and runs
  the record convergence suite on Yjs, Loro and Automerge.
- 192a4ef: Co-edited code (FR-4). `codeSync(handle)` of `@inlay-ts/codemirror` binds CodeMirror 6 to the
  text `code` of a Yjs document (`DocHandle.text` of Dovetail 2.0), with the remote cursors of the
  awareness. `mountCode(handle)` makes the editor for `<Code>` of `@inlay-ts/ember`, which shows
  the `CapabilityError` on Loro and Automerge. `CodeHarness` reads the editor.
  `pipeAwareness` of `@inlay-ts/conformance` sends the awareness states between two documents.

### Patch Changes

- Updated dependencies [a4c930c]
- Updated dependencies [bad670f]
- Updated dependencies [f7bcf90]
- Updated dependencies [0ff9cd4]
- Updated dependencies [6d67af3]
  - @inlay-ts/core@0.1.0
