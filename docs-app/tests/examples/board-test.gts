// The samples of kinds/board.md. Each region is a code block of that page, and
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
import { LatticeBoard } from '@ember-lattice/ember'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, sync } from '@inlay-ts/conformance'
import { createDoc, openDoc } from '@inlay-ts/core'
import { board } from '@inlay-ts/lattice'
import type { Board, Card } from '@inlay-ts/lattice'
import { BoardLaneHarness } from '@inlay-ts/test-support'
// The layout of the board. An app loads the styles of `@ember-lattice/theme`.
import './lattice-board.css'

// #region component
const LANES = ['todo', 'done']
const laneLabel = (lane: string) => (lane === 'todo' ? 'To do' : 'Done')
const statusOf = (card: Card) => String(card['status'])
const titleOf = (card: Card) => String(card['title'])

class SharedBoard extends Component<{ Args: { cards: Board; label: string } }> {
  @tracked items: Card[]

  constructor(owner: Owner, args: { cards: Board; label: string }) {
    super(owner, args)
    this.items = args.cards.items()
    registerDestructor(
      this,
      args.cards.onChange(() => (this.items = args.cards.items())),
    )
  }

  <template>
    <div style='height: 280px'>
      <LatticeBoard
        @items={{this.items}}
        @label={{@label}}
        @lanes={{LANES}}
        @laneOf={{statusOf}}
        @laneLabel={{laneLabel}}
        @onMove={{@cards.move}}
        as |card|
      >
        {{titleOf card}}
      </LatticeBoard>
    </div>
  </template>
}
// #endregion

module('Guide | board', function (hooks) {
  setupRenderingTest(hooks)

  test('two boards on one board document', async function () {
    const engine = yjsEngine()
    const peer = engine.create()
    // #region create
    const handle = engine.create()
    createDoc(handle, 'board')
    const cards = board(openDoc(handle, 'board'), { lane: 'status' })
    cards.add({ id: 'c1', title: 'Write the PRD', status: 'todo' })
    // #endregion
    sync(handle, peer)
    pipe(handle, peer)
    const peerCards = board(openDoc(peer, 'board'), { lane: 'status' })
    await render(
      <template>
        <SharedBoard @cards={{cards}} @label='Mine' />
        <SharedBoard @cards={{peerCards}} @label='Peer' />
      </template>,
    )
    // #region harness
    await cards.move({ id: 'c1' }, 'done', 0, 'todo')
    await settled()
    const peerBoard = [role('region', { name: 'Peer' })]
    const done = BoardLaneHarness.at(ember(), role('listbox', { name: 'Done' }), peerBoard)
    await done.cards.should.deep.equal(['Write the PRD'])
    // #endregion
    handle.destroy()
    peer.destroy()
  })
})
