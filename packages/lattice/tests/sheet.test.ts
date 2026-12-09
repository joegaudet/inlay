import { describe, expect, it } from 'vitest'
import { Workbook } from '@ember-lattice/sheet'
import { createDoc, MemoryAwareness, MemoryMap } from '@inlay-ts/core'
import type { RecordMap } from '@inlay-ts/core'
import { readSheet, sheetCollab, writeSheetOps } from '../src/sheet.ts'
import type { SheetCollab } from '../src/sheet.ts'

/** An engine that computes nothing: these tests read the stored values. */
const engine: ConstructorParameters<typeof Workbook>[0] = {
  load: async () => {},
  apply: async () => [],
  evaluate: async () => null,
  functions: () => [],
}

/** A sheet document in memory, with one sheet of three rows and two columns. */
function sheetHandle() {
  const maps = new Map<string, RecordMap>()
  const handle = {
    engine: { name: 'memory', capabilities: {} },
    awareness: new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' }),
    map(name: string): RecordMap {
      const map = maps.get(name) ?? new MemoryMap()
      maps.set(name, map)
      return map
    },
  }
  createDoc(handle, 'sheet')
  writeSheetOps(handle, [
    { type: 'addSheet', id: 's1', name: 'Budget', rows: ['r1', 'r2', 'r3'], cols: ['a', 'b'] },
  ])
  return handle
}

describe('sheetCollab on a Lattice Workbook', () => {
  it('loads the document into the workbook, and applies a local op to both', async () => {
    const handle = sheetHandle()
    const book = new Workbook(engine)
    await book.load(readSheet(handle))
    const collab: SheetCollab = sheetCollab(handle, book)
    await collab.apply([{ type: 'setCell', sheet: 's1', row: 'r2', col: 'b', value: 42 }])
    expect(book.sheets.map(sheet => [sheet.name, sheet.rows, sheet.cols])).toEqual([
      ['Budget', ['r1', 'r2', 'r3'], ['a', 'b']],
    ])
    expect(book.sheet('s1').cell('r2', 'b')?.value).toBe(42)
    expect(readSheet(handle).sheets[0]?.cells).toEqual([{ row: 'r2', col: 'b', value: 42 }])
  })

  it('gives a change that a peer wrote to the workbook, with its style', async () => {
    const handle = sheetHandle()
    const book = new Workbook(engine)
    await book.load(readSheet(handle))
    const collab = sheetCollab(handle, book)
    const range = { sheet: 's1', start: { row: 'r1', col: 'a' }, end: { row: 'r1', col: 'a' } }
    writeSheetOps(
      handle,
      [
        { type: 'setCell', sheet: 's1', row: 'r1', col: 'a', value: 'Rent' },
        { type: 'setStyle', range, style: { bold: true } },
      ],
      'peer',
    )
    await collab.settled()
    const cell = book.sheet('s1').cell('r1', 'a')
    expect(cell?.value).toBe('Rent')
    expect(cell?.style && book.styles.get(cell.style)).toEqual({ bold: true })
  })
})

describe('writeSheetOps', () => {
  it('keeps only the CellStyle fields of a style, with their types', () => {
    const handle = sheetHandle()
    const range = { sheet: 's1', start: { row: 'r1', col: 'a' }, end: { row: 'r1', col: 'a' } }
    const style = { bold: true, align: 'center' as const, shadow: 'x', border: { top: 'thin' } }
    writeSheetOps(handle, [{ type: 'setStyle', range, style }])
    handle.map('sheet:styles').set(JSON.stringify(['s1', 'r2', 'a']), { bold: 'yes', fill: '#eee' })
    const doc = readSheet(handle)
    const styleOf = (row: string) => {
      const id = doc.sheets[0]?.cells.find(cell => cell.row === row)?.style
      return id ? doc.styles[id] : undefined
    }
    expect(styleOf('r1')).toEqual({ bold: true, align: 'center', border: { top: 'thin' } })
    expect(styleOf('r2')).toEqual({ fill: '#eee' })
  })
})

describe('sheetCollab errors', () => {
  it('gives an error of the workbook to onError, with no unhandled rejection', async () => {
    const handle = sheetHandle()
    const book = new Workbook(engine)
    await book.load(readSheet(handle))
    const errors: unknown[] = []
    const failing = Object.assign(Object.create(book) as Workbook, {
      apply: () => Promise.reject(new Error('IronCalc refused the name')),
    })
    const collab = sheetCollab(handle, failing, { onError: error => errors.push(error) })
    writeSheetOps(handle, [{ type: 'setCell', sheet: 's1', row: 'r1', col: 'a', value: 1 }], 'peer')
    await collab.settled()
    expect(errors).toHaveLength(1)
  })
})
