# Whiteboard

A whiteboard document keeps the nodes and the edges of a Spline flow (`@spline-ts/ember`). Each
node and each edge is its own record of `records:whiteboard`, so the changes of two different
elements merge. It works on each engine.

## Make a whiteboard

```ts
const handle = engine.create()
createDoc(handle, 'whiteboard')
const board = openDoc(handle, 'whiteboard')
board.put({ id: 'n1', element: 'node', position: { x: 40, y: 40 }, data: { label: 'Idea' } })
```

## Bind the flow

`splineSync(records)` of `@inlay-ts/spline` reads the nodes and the edges, writes the changes of
Spline, and gives each remote change as Spline changes. `<Flow>` is controlled, so the app keeps
the nodes and the edges, and applies each change with `applyNodeChanges` and `applyEdgeChanges`:

```ts
class SharedWhiteboard extends Component<{ Args: { board: Records; label: string } }> {
  readonly sync: SplineSync
  @tracked nodes: FlowNode[]
  @tracked edges: FlowEdge[]

  constructor(owner: Owner, args: { board: Records; label: string }) {
    super(owner, args)
    this.sync = splineSync(args.board)
    this.nodes = this.sync.nodes()
    this.edges = this.sync.edges()
    registerDestructor(
      this,
      this.sync.subscribe(changes => {
        this.nodes = applyNodeChanges(this.nodes, changes.nodes)
        this.edges = applyEdgeChanges(this.edges, changes.edges)
      }),
    )
  }

  // Flow is controlled: apply each change, and write it to the document.
  onNodesChange = (changes: NodeChange[]) => {
    this.nodes = applyNodeChanges(this.nodes, changes)
    this.sync.onNodesChange(changes)
  }

  onEdgesChange = (changes: EdgeChange[]) => {
    this.edges = applyEdgeChanges(this.edges, changes)
    this.sync.onEdgesChange(changes)
  }

  <template>
    <div style='height: 280px'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @ariaLabel={{@label}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
      />
    </div>
  </template>
}
```

- The document keeps only the known fields of an element, each with a type check. It does not
  keep Spline state, such as `selected` or `measured`.
- A selection goes to presence only (`{ kind: 'whiteboard', ids }`).
- A change with data that is not JSON writes nothing.
- `toJsonCanvas` and `fromJsonCanvas` export and import [JSON Canvas](https://jsoncanvas.org/).

`WhiteboardHarness` reads the nodes of a flow:

```ts
board.put({ id: 'n2', element: 'node', position: { x: 40, y: 140 }, data: { label: 'Plan' } })
await settled()
const other = WhiteboardHarness.at(ember(), role('application', { name: 'Peer' }))
await other.nodes.should.deep.equal(['Idea', 'Plan'])
```
