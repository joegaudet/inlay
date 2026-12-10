// A workbook in memory for the sheet tests: the parts of the Lattice `Workbook` that
// `sheetCollab` uses, with no formula engine.
import type {
  Area,
  RangeRef,
  SheetBook,
  SheetCell,
  SheetDoc,
  SheetStyle,
  SheetWireOp,
} from '@inlay-ts/lattice/sheet'

const key = (row: string, col: string) => `${row} ${col}`

class MemorySheet {
  readonly cells = new Map<string, SheetCell>()
  frozen = { rows: 0, cols: 0 }
  merges: Area[] = []
  colSizes: Record<string, number> = {}
  rowSizes: Record<string, number> = {}

  constructor(
    readonly id: string,
    public name: string,
    public rows: string[],
    public cols: string[],
  ) {}

  cell(row: string, col: string): SheetCell | undefined {
    return this.cells.get(key(row, col))
  }

  *cellsOf(range: RangeRef): Iterable<[string, string]> {
    const rows = this.rows.slice(
      this.rows.indexOf(range.start.row),
      this.rows.indexOf(range.end.row) + 1,
    )
    const cols = this.cols.slice(
      this.cols.indexOf(range.start.col),
      this.cols.indexOf(range.end.col) + 1,
    )
    for (const row of rows) for (const col of cols) yield [row, col]
  }

  update(row: string, col: string, change: Partial<SheetCell>): void {
    const next = { ...this.cell(row, col), ...change }
    for (const [field, value] of Object.entries(next)) {
      if (value === undefined) Reflect.deleteProperty(next, field)
    }
    if (Object.keys(next).length) this.cells.set(key(row, col), next)
    else this.cells.delete(key(row, col))
  }
}

export class MemoryBook implements SheetBook {
  sheets: MemorySheet[] = []
  names: Record<string, string> = {}
  readonly styles = new Map<string, SheetStyle>()

  static async of(doc: SheetDoc): Promise<MemoryBook> {
    const book = new MemoryBook()
    for (const data of doc.sheets) {
      const sheet = new MemorySheet(data.id, data.name, [...data.rows], [...data.cols])
      for (const { row, col, ...cell } of data.cells) sheet.update(row, col, cell)
      sheet.frozen = { ...data.frozen }
      sheet.merges = [...data.merges]
      sheet.colSizes = { ...data.colSizes }
      sheet.rowSizes = { ...data.rowSizes }
      book.sheets.push(sheet)
    }
    for (const { name, ref } of doc.names) book.names[name] = ref
    for (const [id, style] of Object.entries(doc.styles)) book.styles.set(id, style)
    return Promise.resolve(book)
  }

  sheet(id: string): MemorySheet {
    const sheet = this.sheets.find(s => s.id === id)
    if (!sheet) throw new Error(`No sheet "${id}".`)
    return sheet
  }

  value(sheet: string, row: string, col: string): unknown {
    return this.sheet(sheet).cell(row, col)?.value
  }

  async apply(ops: SheetWireOp[]): Promise<void> {
    for (const op of ops) this.#apply(op)
    return Promise.resolve()
  }

  #apply(op: SheetWireOp): void {
    switch (op.type) {
      case 'setCell':
        return this.sheet(op.sheet).update(op.row, op.col, {
          value: op.formula ? undefined : (op.value ?? undefined),
          formula: op.formula,
        })
      case 'setNote':
        return this.sheet(op.sheet).update(op.row, op.col, { note: op.note ?? undefined })
      case 'setFormat':
      case 'setStyle': {
        const sheet = this.sheet(op.range.sheet)
        for (const [row, col] of sheet.cellsOf(op.range)) {
          if (op.type === 'setFormat') sheet.update(row, col, { format: op.format ?? undefined })
          else {
            const id = op.style ? JSON.stringify(op.style) : undefined
            if (id && op.style) this.styles.set(id, op.style)
            sheet.update(row, col, { style: id })
          }
        }
        return
      }
      case 'insertRows':
      case 'insertCols': {
        const sheet = this.sheet(op.sheet)
        const ids = op.type === 'insertRows' ? sheet.rows : sheet.cols
        const at = op.before === null ? ids.length : ids.indexOf(op.before)
        ids.splice(at, 0, ...op.ids)
        return
      }
      case 'deleteRows':
        this.sheet(op.sheet).rows = this.sheet(op.sheet).rows.filter(id => !op.ids.includes(id))
        return
      case 'deleteCols':
        this.sheet(op.sheet).cols = this.sheet(op.sheet).cols.filter(id => !op.ids.includes(id))
        return
      case 'merge':
        this.sheet(op.range.sheet).merges.push({ start: op.range.start, end: op.range.end })
        return
      case 'unmerge': {
        const sheet = this.sheet(op.range.sheet)
        sheet.merges = sheet.merges.filter(
          m => JSON.stringify(m) !== JSON.stringify({ start: op.range.start, end: op.range.end }),
        )
        return
      }
      case 'freeze':
        this.sheet(op.sheet).frozen = { rows: op.rows, cols: op.cols }
        return
      case 'setName':
        if (op.ref === null) Reflect.deleteProperty(this.names, op.name)
        else this.names[op.name] = op.ref
        return
      case 'addSheet':
        this.sheets.push(new MemorySheet(op.id, op.name, [...op.rows], [...op.cols]))
        return
      case 'removeSheet':
        this.sheets = this.sheets.filter(sheet => sheet.id !== op.id)
        return
      case 'renameSheet':
        this.sheet(op.id).name = op.name
        return
      case 'resizeCols':
      case 'resizeRows': {
        const sheet = this.sheet(op.sheet)
        const sizes = op.type === 'resizeCols' ? sheet.colSizes : sheet.rowSizes
        for (const [id, size] of Object.entries(op.sizes)) {
          if (size === null) Reflect.deleteProperty(sizes, id)
          else sizes[id] = size
        }
        return
      }
    }
  }
}
