# @inlay-ts/conformance

The record convergence suite of Inlay. It runs on each Dovetail CRDT engine: Yjs, Loro and
Automerge.

The package gives the sync helpers of the suite. They use only the public sync methods of a
Dovetail `DocHandle` (`encodeUpdate`, `encodeStateVector`, `applyUpdate` and `onUpdate`):

- `sync(a, b)` gives each peer the changes that it does not have.
- `pipe(a, b)` sends each local change of one peer to the other, until you stop it.
- `REMOTE` is the origin of the changes that they apply.

`pnpm conformance` runs the suite in `suite/`: the tests of FR-2 and FR-3 of the PRD, and a
`fast-check` property test (NFR-1) of 100 runs on 2 to 5 peers for each engine.

MIT licence.
