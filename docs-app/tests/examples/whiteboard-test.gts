// The samples of kinds/whiteboard.md. Each region is a code block of that page, and
// tests/unit/samples-test.ts checks that the page shows the code that runs here.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render, settled } from '@ember/test-helpers'
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { registerDestructor } from '@ember/destroyable'
import type Owner from '@ember/owner'
import { role } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { Flow } from '@spline-ts/ember'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, sync } from '@inlay-ts/conformance'
import { createDoc, openDoc } from '@inlay-ts/core'
import type { Records } from '@inlay-ts/core'
import { applyEdgeChanges, applyNodeChanges, splineSync } from '@inlay-ts/spline'
import type { EdgeChange, FlowEdge, FlowNode, NodeChange, SplineSync } from '@inlay-ts/spline'
import { WhiteboardHarness } from '@inlay-ts/test-support'

// #region component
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
// #endregion

module('Guide | whiteboard', function (hooks) {
  setupRenderingTest(hooks)

  test('two whiteboards on one whiteboard document', async function () {
    const engine = yjsEngine()
    const peer = engine.create()
    // #region create
    const handle = engine.create()
    createDoc(handle, 'whiteboard')
    const board = openDoc(handle, 'whiteboard')
    board.put({ id: 'n1', element: 'node', position: { x: 40, y: 40 }, data: { label: 'Idea' } })
    // #endregion
    sync(handle, peer)
    pipe(handle, peer)
    const peerBoard = openDoc(peer, 'whiteboard')
    await render(
      <template>
        <SharedWhiteboard @board={{board}} @label='Mine' />
        <SharedWhiteboard @board={{peerBoard}} @label='Peer' />
      </template>,
    )
    // #region harness
    board.put({ id: 'n2', element: 'node', position: { x: 40, y: 140 }, data: { label: 'Plan' } })
    await settled()
    const other = WhiteboardHarness.at(ember(), role('application', { name: 'Peer' }))
    await other.nodes.should.deep.equal(['Idea', 'Plan'])
    // #endregion
    handle.destroy()
    peer.destroy()
  })
})
