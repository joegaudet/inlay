# @inlay-ts/spline

Co-edited Spline whiteboards (`@spline-ts/ember`) on Inlay (FR-6 of the PRD). Each node and each
edge is its own record of `records:whiteboard`, so changes of two different elements merge.

```ts
import { openDoc } from '@inlay-ts/core'
import { splineSync } from '@inlay-ts/spline'

const sync = splineSync(openDoc(handle, 'whiteboard'), { origin: user.id, awareness })
```

```hbs
<Flow
  @nodes={{this.nodes}}
  @edges={{this.edges}}
  @onNodesChange={{sync.onNodesChange}}
  @onEdgesChange={{sync.onEdgesChange}}
/>
```

- `nodes()` and `edges()` read the whiteboard. Read them again after each change.
- `onNodesChange` and `onEdgesChange` write each add, remove, move, user resize and data change
  to the document. The document does not keep Spline state such as `selected` or `measured`.
- A selection goes to presence only (`{ kind: 'whiteboard', ids }`). The document does not
  change.
- `subscribe(listener)` gives each remote change as Spline changes (`add`, `replace`,
  `remove`).
- `<Flow>` is controlled. `applyNodeChanges(nodes, changes)` and `applyEdgeChanges(edges, changes)`
  apply the local changes and the remote changes to the nodes and the edges of the app.
- A change with data that is not JSON writes nothing.
- `toJsonCanvas(board)` exports the whiteboard as [JSON Canvas](https://jsoncanvas.org/).
  `fromJsonCanvas(board, file)` imports a file. A file that is not JSON Canvas throws a
  `TypeError`, and nothing is written.

Each node is one record. When two people change the same node at the same time, the document
keeps one of the two changes.

The binding types the Spline changes structurally, so the package has no runtime dependency on
Spline.

MIT licence.
