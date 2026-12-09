---
'@inlay-ts/spline': minor
---

`splineSync(board, { origin, awareness })` binds the whiteboard records to a Spline `<Flow>`:
node and edge changes become record writes, a selection goes to presence only, and remote
changes come back as Spline changes. `toJsonCanvas` and `fromJsonCanvas` export and import JSON
Canvas.
