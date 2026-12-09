# Board

A board document keeps cards in lanes, for a Lattice board (`@ember-lattice/ember`). Each card
is one value of the map `records:board`, with its id as the key. It works on each engine.

## Make a board

`board(map, { lane })` of `@inlay-ts/lattice` gives the cards. `lane` is the field of a card
that is its lane key:

```ts
const handle = engine.create()
createDoc(handle, 'board')
const cards = board(openDoc(handle, 'board'), { lane: 'status' })
cards.add({ id: 'c1', title: 'Write the PRD', status: 'todo' })
```

## Show the board

Load the styles of `@ember-lattice/theme`: the lanes need them for their layout.

`items()` gives the cards by rank, then by id. Give them to `@items`, and read them again after
each `onChange`. `move` is the `@onMove` of `<LatticeBoard>`: it writes the lane and a string rank
of the card, so the moves of two people merge:

```ts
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
```

A move on one board shows on each board of the document. `BoardLaneHarness` reads the cards of
one lane:

```ts
await cards.move({ id: 'c1' }, 'done', 0, 'todo')
await settled()
const peerBoard = [role('region', { name: 'Peer' })]
const done = BoardLaneHarness.at(ember(), role('listbox', { name: 'Done' }), peerBoard)
await done.cards.should.deep.equal(['Write the PRD'])
```
