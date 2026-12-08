# @inlay-ts/lattice

A Lattice board on a map of cards with a string rank (FR-5 of the PRD, ADR 0001). The binding
types the board structurally, so it has no runtime dependency on Lattice.

```ts
import { board } from '@inlay-ts/lattice'

const cards = board(handle.map('records:board'), { lane: 'status' })
cards.add({ id: 'c1', title: 'Write the PRD', status: 'todo' })
```

```hbs
<LatticeBoard
  @items={{this.items}}
  @label='Cards by status'
  @getItemId={{this.idOf}}
  @lanes={{this.statuses}}
  @laneOf={{this.statusOf}}
  @onMove={{this.cards.move}}
  as |card|
>
  {{card.title}}
</LatticeBoard>
```

- A card is a JSON object with an `id` and a `rank`, in one value of the map. The key is the id.
- `items()` gives the cards by rank, then by id. Give them to `@items`, and read them again
  after each `onChange`.
- `move` is the `@onMove` of a `LatticeBoard`. It writes the lane and a string rank
  (`rankBetween` of `@inlay-ts/core`), so 100 moves to one place do not run out of rank space.
- A card with a number rank is from a board before Inlay (Dovetail ADR 0031). Number ranks sort
  first. A card that moves gets a string rank. A drop before a card with a number rank goes to
  the first place after the number ranks of the lane, because no string rank sorts before a
  number rank.

## The sheet

`@inlay-ts/lattice/sheet` keeps a Lattice sheet (`@ember-lattice/sheet` 1.2) on a sheet document
(work item I16, ADR 0005). Install `@ember-lattice/sheet`: it is an optional peer.

```ts
import { readSheet, sheetCollab, writeSheetOps } from '@inlay-ts/lattice/sheet'

createDoc(handle, 'sheet')
writeSheetOps(handle, [{ type: 'addSheet', id: 's1', name: 'Budget', rows: ['r1'], cols: ['a'] }])
const book = new Workbook(engine)
await book.load(readSheet(handle))
const collab = sheetCollab(handle, book) // the @collab of <LatticeSheet>
```

- The sheets, the rows and the columns are records of `records:sheet`. Two rows that two people
  insert at the same place both stay.
- Each field of each cell is its own key (the last write wins).
- `sheetCollab` implements the `SheetCollab` of Lattice: local ops, undo, redo, the ops of the
  other people, and presence through the view field of the Inlay presence.

MIT licence.
