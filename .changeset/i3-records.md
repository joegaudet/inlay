---
'@inlay-ts/core': minor
'@inlay-ts/conformance': minor
---

`@inlay-ts/core` gives records with a string rank on a structural `RecordMap`: `records(map)`
with `put`, `patch`, `move`, `remove`, `children` and `parentOf`, and `rankBetween` and
`compareRanks`. A record with a deleted parent shows under the root, and a parent loop breaks at
its smallest id (ADR 0001). `@inlay-ts/conformance` gives `pipe`, `sync` and `REMOTE`, and runs
the record convergence suite on Yjs, Loro and Automerge.
