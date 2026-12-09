# Sheet

A sheet document keeps the sheets, the cells and the formulas of a Lattice sheet
(`@ember-lattice/sheet`). It works on each engine.

- The sheets, the rows and the columns are records of `records:sheet`. When two people insert a
  row at the same place, both rows stay, in one order on each client.
- Each field of each cell is its own key: the value or the formula, the note, the number format
  and the style. When two people write two fields of one cell, both fields stay. When they write
  the same field, the last write wins.
- The frozen panes, the names and the merged cells are keys of `sheet:settings`.
- The width of each column and the height of each row are keys of `sheet:settings`. A peer sees
  a resize while the drag goes on. Undo goes back to the size before the drag.
- A cell of a deleted row or column does not show.

## Make a sheet

`writeSheetOps` of `@inlay-ts/lattice/sheet` writes Lattice ops into the document. A formula
refers to a cell by its column and row ids (`{{a,r1}}`), so it moves with its row:

```ts
const handle = engine.create()
createDoc(handle, 'sheet')
writeSheetOps(openDoc(handle, 'sheet'), [
  { type: 'addSheet', id: 's1', name: 'Budget', rows: ['r1', 'r2'], cols: ['a', 'b'] },
  { type: 'setCell', sheet: 's1', row: 'r1', col: 'a', value: 12 },
  { type: 'setCell', sheet: 's1', row: 'r2', col: 'a', formula: '={{a,r1}}*2' },
])
```

## Show the sheet

Load the styles of `@ember-lattice/theme`: the grid needs them for its layout. The formulas need
a formula engine: this sample runs IronCalc (`@ember-lattice/formula-ironcalc`) in a worker.

`readSheet` gives the document as a Lattice `WorkbookDoc`. Load it into the `Workbook`, then give
the workbook to `sheetCollab`. The collab is the `@collab` of `<LatticeSheet>`:

- A local edit changes the workbook and the document. Undo and redo apply the inverse ops, as the
  `CollabSession` of Lattice does. A delete of rows, columns or a sheet cannot be undone.
- A change of a different person comes to the workbook, and to the sheet.
- The cursor, the selected range and the edited cell of each person go to the view field of the
  Inlay presence. The sheet shows the other people.

```ts
class SharedSheet extends Component<{ Args: { handle: SheetHandle; label: string } }> {
  readonly worker = new Worker(new URL('../../workers/ironcalc.worker.ts', import.meta.url), {
    type: 'module',
  })
  readonly book = new Workbook(createWorkerEngine(this.worker))
  readonly editing = new EditController({ onCellEdit: sheetCellEdit })
  @tracked collab: InlaySheetCollab | null = null
  @tracked error: string | null = null

  constructor(owner: Owner, args: { handle: SheetHandle; label: string }) {
    super(owner, args)
    registerDestructor(this, () => {
      this.collab?.destroy()
      this.worker.terminate()
    })
    // A document that IronCalc refuses shows an error, not an empty pane.
    void Promise.resolve()
      .then(() => this.book.load(readSheet(args.handle)))
      .then(() => {
        if (!this.isDestroying) this.collab = sheetCollab(args.handle, this.book)
      })
      .catch((error: unknown) => {
        if (!this.isDestroying) this.error = error instanceof Error ? error.message : String(error)
      })
  }

  <template>
    <div class='inlay-sheet-pane' data-test-inlay-sheet-pane>
      {{#if this.error}}
        <Alert @variant='destructive' data-test-inlay-sheet-error as |a|>
          <a.Title>This sheet cannot open</a.Title>
          <a.Description>{{this.error}}</a.Description>
        </Alert>
      {{else if this.collab}}
        <LatticeSheet
          @workbook={{this.book}}
          @label={{@label}}
          @editing={{this.editing}}
          @collab={{this.collab}}
        />
      {{/if}}
    </div>
  </template>
}
```

An edit on one sheet shows on each sheet of the document. `SheetHarness` reads the cells of one
sheet:

```ts
const peerSheet = SheetHarness.at(ember(), role('group', { name: 'Peer' }))
await peerSheet.waitForCell('24')
writeSheetOps(handle, [{ type: 'setCell', sheet: 's1', row: 'r1', col: 'b', value: 'Rent' }])
await peerSheet.waitForCell('Rent')
await peerSheet.cells.should.contain('Rent')
```
