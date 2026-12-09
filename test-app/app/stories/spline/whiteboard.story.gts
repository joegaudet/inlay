// Two Spline whiteboards on one whiteboard document: Ana and Ben each have a Yjs document, and
// the two documents send each update to the other, as a room does. Each node and each edge is
// its own record (FR-6).
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { registerDestructor } from '@ember/destroyable'
import type Owner from '@ember/owner'
import { Flow } from '@spline-ts/ember'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, sync } from '@inlay-ts/conformance'
import { createDoc, openDoc } from '@inlay-ts/core'
import type { Records } from '@inlay-ts/core'
import { applyEdgeChanges, applyNodeChanges, splineSync } from '@inlay-ts/spline'
import type { EdgeChange, FlowEdge, FlowNode, NodeChange, SplineSync } from '@inlay-ts/spline'
import Surface from '../ember/surface.gts'

const engine = yjsEngine()
const ana = engine.create()
const ben = engine.create()
createDoc(ana, 'whiteboard')
const anaBoard = openDoc(ana, 'whiteboard')
anaBoard.put({ id: 'n1', element: 'node', position: { x: 20, y: 40 }, data: { label: 'Idea' } })
anaBoard.put({ id: 'n2', element: 'node', position: { x: 220, y: 40 }, data: { label: 'Plan' } })
anaBoard.put({ id: 'e1', element: 'edge', source: 'n1', target: 'n2' })
sync(ana, ben)
pipe(ana, ben)
const benBoard = openDoc(ben, 'whiteboard')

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

  onNodesChange = (changes: NodeChange[]) => {
    this.nodes = applyNodeChanges(this.nodes, changes)
    this.sync.onNodesChange(changes)
  }

  onEdgesChange = (changes: EdgeChange[]) => {
    this.edges = applyEdgeChanges(this.edges, changes)
    this.sync.onEdgesChange(changes)
  }

  <template>
    <div style="height: 260px">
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

export const story = { name: 'Inlay/Whiteboard/Two whiteboards' }

export const template = <template>
  <Surface @title="Drag a node on one whiteboard: it moves on the other.">
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem">
      <SharedWhiteboard @board={{anaBoard}} @label="Whiteboard of Ana" />
      <SharedWhiteboard @board={{benBoard}} @label="Whiteboard of Ben" />
    </div>
  </Surface>
</template>
