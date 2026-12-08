---
'@inlay-ts/spline': minor
'@inlay-ts/test-support': minor
---

`applyNodeChanges` and `applyEdgeChanges` of `@inlay-ts/spline` apply Spline changes to the nodes
and the edges of the app, for the controlled `<Flow>`. The change types accept the data of Spline
(`Record<string, unknown>`), and a change with data that is not JSON writes nothing.
`BoardLaneHarness`, `FormHarness` and `WhiteboardHarness` read a Lattice board, a Formwright form
and a Spline whiteboard on Inlay.
`formAnswers` of `@inlay-ts/formwright` takes `read`: in Ember, give `get` of `@ember/object`, so
that a form renders a remote change.
