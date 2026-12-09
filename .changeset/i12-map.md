---
'@inlay-ts/meridian': minor
'@inlay-ts/ember': minor
'@inlay-ts/test-support': minor
---

Co-edited maps (FR-10, FR-11). `drawSync(records)` of `@inlay-ts/meridian` keeps each feature of
Meridian Draw as one record by its id, and never writes a feature in progress. `<MapFollow>` of
`@inlay-ts/ember` owns the camera of a `<MeridianMap>`, writes it to the awareness at most 10
times each second, and follows the camera of a person with the follow statechart. `MapHarness`
reads it.
