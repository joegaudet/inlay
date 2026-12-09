// Two Lattice boards on one board document: Ana and Ben each have a Yjs document, and the two
// documents send each update to the other, as a room does. A card that moves on one board moves
// on the other (FR-5).
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { registerDestructor } from '@ember/destroyable'
import type Owner from '@ember/owner'
import { LatticeBoard } from '@ember-lattice/ember'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, sync } from '@inlay-ts/conformance'
import { createDoc, openDoc } from '@inlay-ts/core'
import { board } from '@inlay-ts/lattice'
import type { Board, Card } from '@inlay-ts/lattice'
import Surface from '../ember/surface.gts'
// The layout of the board. An app loads the styles of `@ember-lattice/theme`.
import './lattice-board.css'

const LANES = ['todo', 'doing', 'done']
const LABELS: Record<string, string> = { todo: 'To do', doing: 'Doing', done: 'Done' }
const laneLabel = (lane: string) => LABELS[lane] ?? lane
const statusOf = (card: Card) => String(card['status'])
const titleOf = (card: Card) => String(card['title'])

const engine = yjsEngine()
const ana = engine.create()
const ben = engine.create()
createDoc(ana, 'board')
const anaCards = board(openDoc(ana, 'board'), { lane: 'status' })
anaCards.add({ id: 'c1', title: 'Write the PRD', status: 'done' })
anaCards.add({ id: 'c2', title: 'Build the relay', status: 'doing' })
anaCards.add({ id: 'c3', title: 'Ship the demos', status: 'todo' })
sync(ana, ben)
pipe(ana, ben)
const benCards = board(openDoc(ben, 'board'), { lane: 'status' })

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
    <div style="height: 260px">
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

export const story = { name: 'Inlay/Board/Two boards' }

export const template = <template>
  <Surface @title="Move a card on one board: it moves on the other.">
    <SharedBoard @cards={{anaCards}} @label="Board of Ana" />
    <SharedBoard @cards={{benCards}} @label="Board of Ben" />
  </Surface>
</template>
