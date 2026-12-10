// Sheets on each engine (work item I16): the cells, the rows and the columns of a sheet merge
// under edits at the same time, and `sheetCollab` gives the merged ops to a workbook.
import { afterEach, describe, expect, it } from 'vitest'
import { createDoc } from '@inlay-ts/core'
import { readSheet, sheetCollab, writeSheetOps } from '@inlay-ts/lattice/sheet'
import type { SheetCollab, SheetWireOp } from '@inlay-ts/lattice/sheet'
import type { DocEngine, DocHandle } from '@dovetail-ts/crdt'
import { pipe, pipeAwareness, sync } from '../src/index.ts'
import { MemoryBook } from './memory-book.ts'

const SHEET: SheetWireOp = {
  type: 'addSheet',
  id: 's1',
  name: 'Budget',
  rows: ['r1', 'r2', 'r3'],
  cols: ['a', 'b'],
}

const set = (row: string, col: string, value: string | number): SheetWireOp => ({
  type: 'setCell',
  sheet: 's1',
  row,
  col,
  value,
})

/** Runs the sheet tests on the documents of `engine`. */
export function sheetSuite(engine: () => DocEngine): void {
  const open: DocHandle[] = []
  const make = () => {
    const handle = engine().create()
    open.push(handle)
    return handle
  }
  /** Two documents of one sheet, before any sync after the first. */
  const pair = () => {
    const ana = make()
    createDoc(ana, 'sheet')
    writeSheetOps(ana, [SHEET])
    const ben = make()
    sync(ana, ben)
    return { ana, ben }
  }

  afterEach(() => {
    for (const handle of open.splice(0)) handle.destroy()
  })

  describe('sheets', () => {
    it('read back the ops that a document wrote', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [
        set('r1', 'a', 'Rent'),
        { type: 'setCell', sheet: 's1', row: 'r1', col: 'b', formula: '=1+1' },
        { type: 'setNote', sheet: 's1', row: 'r1', col: 'a', note: 'Monthly' },
        { type: 'freeze', sheet: 's1', rows: 1, cols: 0 },
        { type: 'setName', name: 'TOTAL', ref: 's1!b1' },
        {
          type: 'merge',
          range: { sheet: 's1', start: { row: 'r2', col: 'a' }, end: { row: 'r2', col: 'b' } },
        },
      ])
      sync(ana, ben)
      expect(readSheet(ben)).toEqual({
        sheets: [
          {
            id: 's1',
            name: 'Budget',
            rows: ['r1', 'r2', 'r3'],
            cols: ['a', 'b'],
            cells: [
              { row: 'r1', col: 'a', value: 'Rent', note: 'Monthly' },
              { row: 'r1', col: 'b', formula: '=1+1' },
            ],
            frozen: { rows: 1, cols: 0 },
            merges: [{ start: { row: 'r2', col: 'a' }, end: { row: 'r2', col: 'b' } }],
          },
        ],
        names: [{ name: 'TOTAL', ref: 's1!b1' }],
        styles: {},
      })
    })

    it('converge after two writes to one cell at the same time', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [set('r1', 'a', 'Ana')])
      writeSheetOps(ben, [set('r1', 'a', 'Ben')])
      sync(ana, ben)
      expect(readSheet(ana)).toEqual(readSheet(ben))
      expect(readSheet(ana).sheets[0]?.cells).toHaveLength(1)
    })

    it('keep both rows that two people insert before the same row', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [{ type: 'insertRows', sheet: 's1', ids: ['x1', 'x2'], before: 'r2' }])
      writeSheetOps(ben, [{ type: 'insertRows', sheet: 's1', ids: ['y1'], before: 'r2' }])
      sync(ana, ben)
      const rows = readSheet(ana).sheets[0]?.rows ?? []
      expect(readSheet(ben).sheets[0]?.rows).toEqual(rows)
      expect(rows).toHaveLength(6)
      // The rows of one insert keep their order. A row of the peer can go between them.
      expect(rows.indexOf('x1')).toBeLessThan(rows.indexOf('x2'))
      expect(rows.slice(0, 1)).toEqual(['r1'])
      expect(rows.slice(-2)).toEqual(['r2', 'r3'])
    })

    it('drop the cell of a row that a different person deleted at the same time', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [{ type: 'deleteRows', sheet: 's1', ids: ['r2'] }])
      writeSheetOps(ben, [set('r2', 'a', 'Lost'), set('r3', 'a', 'Kept')])
      sync(ana, ben)
      expect(readSheet(ana)).toEqual(readSheet(ben))
      expect(readSheet(ana).sheets[0]?.rows).toEqual(['r1', 'r3'])
      expect(readSheet(ana).sheets[0]?.cells).toEqual([{ row: 'r3', col: 'a', value: 'Kept' }])
    })

    it('converge after a new sheet and a rename at the same time', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [
        { type: 'addSheet', id: 's2', name: 'Notes', rows: ['n1'], cols: ['c1'] },
      ])
      writeSheetOps(ben, [{ type: 'renameSheet', id: 's1', name: 'Plan' }])
      sync(ana, ben)
      expect(readSheet(ana)).toEqual(readSheet(ben))
      expect(readSheet(ana).sheets.map(sheet => sheet.name)).toEqual(['Plan', 'Notes'])
    })

    it('give each sheet a valid name, unique without case, in the same way on each client', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [
        { type: 'addSheet', id: 's2', name: 'budget', rows: ['n1'], cols: ['c1'] },
        { type: 'addSheet', id: 's3', name: "'a/b[c]:*?'", rows: ['n1'], cols: ['c1'] },
        { type: 'addSheet', id: 's4', name: '  ', rows: ['n1'], cols: ['c1'] },
        { type: 'addSheet', id: 's5', name: 'x'.repeat(40), rows: ['n1'], cols: ['c1'] },
      ])
      sync(ana, ben)
      expect(readSheet(ana).sheets.map(sheet => sheet.name)).toEqual([
        'Budget',
        'budget (2)',
        'abc',
        'Sheet4',
        'x'.repeat(31),
      ])
      expect(readSheet(ben)).toEqual(readSheet(ana))
    })

    it('drop a defined name that is not valid, and clamp the frozen panes to the sheet', () => {
      const { ana } = pair()
      writeSheetOps(ana, [
        { type: 'setName', name: 'Total', ref: '{{a,r1}}' },
        { type: 'setName', name: 'A1', ref: '{{a,r1}}' },
        { type: 'setName', name: '1x', ref: '{{a,r1}}' },
        { type: 'setName', name: 'total', ref: '{{a,r2}}' },
        { type: 'freeze', sheet: 's1', rows: 99, cols: -2 },
      ])
      const doc = readSheet(ana)
      expect(doc.names).toEqual([{ name: 'Total', ref: '{{a,r1}}' }])
      expect(doc.sheets[0]?.frozen).toEqual({ rows: 3, cols: 0 })
    })

    it('keep the size of each column and row, and drop the size of a line that is gone (I23)', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [
        { type: 'resizeCols', sheet: 's1', sizes: { a: 180, b: 90 } },
        { type: 'resizeRows', sheet: 's1', sizes: { r2: 60 } },
        { type: 'resizeCols', sheet: 's1', sizes: { b: null } },
        { type: 'deleteRows', sheet: 's1', ids: ['r2'] },
        { type: 'resizeRows', sheet: 's1', sizes: { r3: 44 } },
      ])
      sync(ana, ben)
      const sheet = readSheet(ben).sheets[0]
      expect(sheet?.colSizes).toEqual({ a: 180 })
      expect(sheet?.rowSizes).toEqual({ r3: 44 })
    })

    it('read each size in the limits of Lattice, so a bad size of a peer gives one fit size (I23)', () => {
      const { ana } = pair()
      writeSheetOps(ana, [
        { type: 'resizeCols', sheet: 's1', sizes: { a: 5000, b: 99.5 } },
        { type: 'resizeRows', sheet: 's1', sizes: { r1: 3 } },
      ])
      const sheet = readSheet(ana).sheets[0]
      expect(sheet?.colSizes).toEqual({ a: 2000, b: 100 })
      expect(sheet?.rowSizes).toEqual({ r1: 16 })
    })

    it('give a sheet with no sizes no size fields, as before (I23)', () => {
      const { ana } = pair()
      expect(Object.keys(readSheet(ana).sheets[0] ?? {})).not.toContain('colSizes')
      expect(Object.keys(readSheet(ana).sheets[0] ?? {})).not.toContain('rowSizes')
    })

    it('converge after two sizes of one column at the same time, and keep other columns (I23)', () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [{ type: 'resizeCols', sheet: 's1', sizes: { a: 150 } }])
      writeSheetOps(ben, [{ type: 'resizeCols', sheet: 's1', sizes: { a: 220, b: 70 } }])
      sync(ana, ben)
      expect(readSheet(ana)).toEqual(readSheet(ben))
      const sizes = readSheet(ana).sheets[0]?.colSizes
      expect([150, 220]).toContain(sizes?.['a'])
      expect(sizes?.['b']).toBe(70)
    })

    it('style each cell of a range, one cell at a time', () => {
      const { ana, ben } = pair()
      const range = { sheet: 's1', start: { row: 'r1', col: 'a' }, end: { row: 'r2', col: 'a' } }
      writeSheetOps(ana, [{ type: 'setStyle', range, style: { bold: true } }])
      writeSheetOps(ben, [{ type: 'setFormat', range, format: '0.00' }])
      sync(ana, ben)
      const sheet = readSheet(ana)
      expect(sheet).toEqual(readSheet(ben))
      const cells = sheet.sheets[0]?.cells ?? []
      expect(
        cells.map(cell => [cell.row, cell.format, cell.style && sheet.styles[cell.style]]),
      ).toEqual([
        ['r1', '0.00', { bold: true }],
        ['r2', '0.00', { bold: true }],
      ])
    })
  })

  describe('sheetCollab', () => {
    /** A workbook and a collab on each of two piped documents. */
    async function linked() {
      const { ana, ben } = pair()
      pipe(ana, ben)
      pipeAwareness(ana.awareness, ben.awareness)
      ana.awareness.setLocalStateField('user', { id: 'ana', name: 'Ana', color: '#1d4ed8' })
      ben.awareness.setLocalStateField('user', { id: 'ben', name: 'Ben', color: '#b91c1c' })
      const anaBook = await MemoryBook.of(readSheet(ana))
      const benBook = await MemoryBook.of(readSheet(ben))
      const anas = sheetCollab(ana, anaBook)
      const bens = sheetCollab(ben, benBook)
      const remote: SheetWireOp[][] = []
      bens.onRemote = ops => remote.push(ops)
      return { anaBook, benBook, anas, bens, remote }
    }

    const settle = (collab: SheetCollab & { settled(): Promise<void> }) => collab.settled()

    it('applies a local op to the workbook, and gives it to the workbook of the peer', async () => {
      const { anaBook, benBook, anas, bens, remote } = await linked()
      await anas.apply([set('r1', 'a', 'Rent')])
      expect(anaBook.value('s1', 'r1', 'a')).toBe('Rent')
      await settle(bens)
      expect(benBook.value('s1', 'r1', 'a')).toBe('Rent')
      expect(remote).toEqual([
        [{ type: 'setCell', sheet: 's1', row: 'r1', col: 'a', value: 'Rent' }],
      ])
    })

    it('gives the rows of the peer to the workbook, in their place', async () => {
      const { benBook, anas, bens } = await linked()
      await anas.apply([{ type: 'insertRows', sheet: 's1', ids: ['x1', 'x2'], before: 'r2' }])
      await settle(bens)
      expect(benBook.sheet('s1').rows).toEqual(['r1', 'x1', 'x2', 'r2', 'r3'])
      await anas.apply([{ type: 'deleteRows', sheet: 's1', ids: ['x1'] }])
      await settle(bens)
      expect(benBook.sheet('s1').rows).toEqual(['r1', 'x2', 'r2', 'r3'])
    })

    it('undoes and redoes a local change, and the peer gets each step', async () => {
      const { anaBook, benBook, anas, bens } = await linked()
      await anas.apply([set('r1', 'a', 'One')])
      await anas.apply([set('r1', 'a', 'Two')])
      await anas.undo()
      expect(anaBook.value('s1', 'r1', 'a')).toBe('One')
      await anas.redo()
      expect(anaBook.value('s1', 'r1', 'a')).toBe('Two')
      await anas.undo()
      await anas.undo()
      expect(anaBook.value('s1', 'r1', 'a')).toBeUndefined()
      await settle(bens)
      expect(benBook.value('s1', 'r1', 'a')).toBeUndefined()
      expect(await anas.undo()).toEqual([])
    })

    it('skips an op that does not fit the workbook', async () => {
      const { anaBook, anas } = await linked()
      await anas.apply([set('nope', 'a', 'Lost')])
      expect(anaBook.value('s1', 'nope', 'a')).toBeUndefined()
      expect(await anas.undo()).toEqual([])
    })

    it('keeps one sheet when two people each remove a different sheet', async () => {
      const { ana, ben } = pair()
      writeSheetOps(ana, [
        { type: 'addSheet', id: 's2', name: 'Notes', rows: ['n1'], cols: ['c1'] },
      ])
      sync(ana, ben)
      const anas = sheetCollab(ana, await MemoryBook.of(readSheet(ana)))
      const bens = sheetCollab(ben, await MemoryBook.of(readSheet(ben)))
      writeSheetOps(ana, [{ type: 'removeSheet', id: 's1' }], 'ana')
      writeSheetOps(ben, [{ type: 'removeSheet', id: 's2' }], 'ben')
      sync(ana, ben)
      await anas.settled()
      await bens.settled()
      sync(ana, ben)
      expect(readSheet(ana).sheets).toHaveLength(1)
      expect(readSheet(ana)).toEqual(readSheet(ben))
      anas.destroy()
      bens.destroy()
    })

    it('gives the workbook the changes that came while it loaded', async () => {
      const { ana } = pair()
      const book = await MemoryBook.of(readSheet(ana))
      writeSheetOps(ana, [set('r1', 'a', 'Early')], 'peer')
      const anas = sheetCollab(ana, book)
      await anas.settled()
      expect(book.value('s1', 'r1', 'a')).toBe('Early')
      anas.destroy()
    })

    it('gives each size of a drag to the peer while the drag goes on (I23)', async () => {
      const { benBook, anas, bens, remote } = await linked()
      await anas.apply([{ type: 'resizeCols', sheet: 's1', sizes: { a: 120 } }])
      await settle(bens)
      expect(benBook.sheet('s1').colSizes).toEqual({ a: 120 })
      await anas.apply([{ type: 'resizeCols', sheet: 's1', sizes: { a: 140 } }])
      await settle(bens)
      expect(benBook.sheet('s1').colSizes).toEqual({ a: 140 })
      await anas.apply([{ type: 'resizeRows', sheet: 's1', sizes: { r1: 40 } }])
      await settle(bens)
      expect(benBook.sheet('s1').rowSizes).toEqual({ r1: 40 })
      expect(remote.flat().map(op => op.type)).toEqual(['resizeCols', 'resizeCols', 'resizeRows'])
    })

    it('undoes a drag (one group) as one step, and the next drag as a different step (I23)', async () => {
      const { ana, ben } = pair()
      pipe(ana, ben)
      const anaBook = await MemoryBook.of(readSheet(ana))
      const benBook = await MemoryBook.of(readSheet(ben))
      const anas = sheetCollab(ana, anaBook)
      const bens = sheetCollab(ben, benBook)
      const drag = async (group: string, ...sizes: number[]) => {
        for (const size of sizes)
          await anas.apply([{ type: 'resizeCols', sheet: 's1', sizes: { a: size } }], { group })
      }
      await drag('resize 1', 110, 130, 150)
      await drag('resize 2', 170, 190)
      await anas.undo()
      expect(anaBook.sheet('s1').colSizes).toEqual({ a: 150 })
      await anas.undo()
      expect(anaBook.sheet('s1').colSizes).toEqual({})
      await settle(bens)
      expect(benBook.sheet('s1').colSizes).toEqual({})
      expect(readSheet(ana).sheets[0]?.colSizes).toBeUndefined()
      await anas.redo()
      expect(anaBook.sheet('s1').colSizes).toEqual({ a: 150 })
      anas.destroy()
      bens.destroy()
    })

    it('skips the size of a column that is not in the sheet (I23)', async () => {
      const { anaBook, anas } = await linked()
      await anas.apply([{ type: 'resizeCols', sheet: 's1', sizes: { nope: 200, a: 90 } }])
      expect(anaBook.sheet('s1').colSizes).toEqual({ a: 90 })
      await anas.apply([{ type: 'resizeCols', sheet: 'nope', sizes: { a: 90 } }])
      expect(await anas.undo()).toEqual([{ type: 'resizeCols', sheet: 's1', sizes: { a: null } }])
    })

    it('shows the cursor, the range and the edited cell of the peer', async () => {
      const { anas, bens } = await linked()
      const seen: string[][] = []
      bens.onPresence = peers => seen.push(peers.map(peer => peer.name))
      const cell = { sheet: 's1', row: 'r1', col: 'a' }
      anas.setPresence({ cursor: cell, selection: null })
      anas.setEditing(cell)
      expect(bens.peers).toMatchObject([
        { name: 'Ana', color: '#1d4ed8', cursor: cell, selection: null, editing: cell },
      ])
      expect(seen.at(-1)).toEqual(['Ana'])
      expect(anas.peers).toEqual([])
    })
  })
}
