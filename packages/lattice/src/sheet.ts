// The sheet kind on Inlay (work item I16, ADR 0005): a Lattice sheet on a Dovetail document.
//
// The sheets, the rows and the columns are records of `records:sheet`, so two rows that two
// people insert at the same place both stay, in one order. Each field of each cell is its own key
// (the last write wins), so a value and a note of one cell merge. The other settings (the frozen
// panes, the names and the merges) are keys of `sheet:settings`.
//
// `sheetCollab` implements the `SheetCollab` of `@ember-lattice/sheet` 1.2.0. The types here are
// structural, so this entry has no runtime dependency on Lattice.
import { fitSize } from '@ember-lattice/sheet'
import { Records, views } from '@inlay-ts/core'
import type {
  JsonObject,
  JsonValue,
  KindHandle,
  PresenceAwareness,
  RecordMap,
} from '@inlay-ts/core'

/** A cell value of Lattice. */
export type CellValue = number | string | boolean | null | { error: string }

/** A cell position by ids. */
export interface CellRef {
  sheet: string
  row: string
  col: string
}

/** A rectangle by the ids of its top-left and bottom-right cells. */
export interface RangeRef {
  sheet: string
  start: { row: string; col: string }
  end: { row: string; col: string }
}

/** A merged area of one sheet. */
export interface Area {
  start: { row: string; col: string }
  end: { row: string; col: string }
}

type Border = { top?: string; right?: string; bottom?: string; left?: string }

/** The style of a cell: the fields of the Lattice `CellStyle`, typed structurally. */
export interface SheetStyle {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  color?: string
  fill?: string
  align?: 'left' | 'center' | 'right'
  valign?: 'top' | 'middle' | 'bottom'
  wrap?: boolean
  border?: Border
}

const FLAGS = ['bold', 'italic', 'underline', 'strike', 'wrap'] as const
const COLORS = ['color', 'fill'] as const
const SIDES = ['top', 'right', 'bottom', 'left'] as const
const ALIGNS = ['left', 'center', 'right'] as const
const VALIGNS = ['top', 'middle', 'bottom'] as const

const oneOf = <T extends string>(options: readonly T[], value: unknown): T | undefined =>
  options.find(option => option === value)

/**
 * The style as it goes into the document, or as it comes out. Only the `CellStyle` fields with
 * the right type stay, so a stored style that a different client wrote cannot break the sheet.
 */
function cleanStyle(source: { readonly [key: string]: unknown }): SheetStyle {
  const style: SheetStyle = {}
  for (const flag of FLAGS) if (typeof source[flag] === 'boolean') style[flag] = source[flag]
  for (const color of COLORS) if (typeof source[color] === 'string') style[color] = source[color]
  const align = oneOf(ALIGNS, source['align'])
  if (align) style.align = align
  const valign = oneOf(VALIGNS, source['valign'])
  if (valign) style.valign = valign
  const border = source['border']
  if (typeof border === 'object' && border !== null) {
    const sides: Border = {}
    for (const side of SIDES) {
      const value: unknown = Reflect.get(border, side)
      if (typeof value === 'string') sides[side] = value
    }
    style.border = sides
  }
  return style
}

/** The style as a JSON object for the document. */
function styleJson(style: SheetStyle): JsonObject {
  const json: JsonObject = {}
  for (const [key, value] of Object.entries(cleanStyle({ ...style }))) json[key] = value
  return json
}

/** The ops that go over the wire (`SheetWireOp` of `@ember-lattice/sheet`). */
export type SheetWireOp =
  | {
      type: 'setCell'
      sheet: string
      row: string
      col: string
      value?: CellValue
      formula?: string
    }
  | { type: 'insertRows'; sheet: string; ids: string[]; before: string | null }
  | { type: 'deleteRows'; sheet: string; ids: string[] }
  | { type: 'insertCols'; sheet: string; ids: string[]; before: string | null }
  | { type: 'deleteCols'; sheet: string; ids: string[] }
  | { type: 'setFormat'; range: RangeRef; format: string | null }
  | { type: 'setStyle'; range: RangeRef; style: SheetStyle | null }
  | { type: 'merge'; range: RangeRef }
  | { type: 'unmerge'; range: RangeRef }
  | { type: 'setName'; name: string; ref: string | null }
  | { type: 'addSheet'; id: string; name: string; rows: string[]; cols: string[] }
  | { type: 'removeSheet'; id: string }
  | { type: 'renameSheet'; id: string; name: string }
  | { type: 'setNote'; sheet: string; row: string; col: string; note: string | null }
  | { type: 'freeze'; sheet: string; rows: number; cols: number }
  | { type: 'resizeCols'; sheet: string; sizes: Record<string, number | null> }
  | { type: 'resizeRows'; sheet: string; sizes: Record<string, number | null> }

/** The stored fields of one cell. `style` is the id of a style of the workbook. */
export interface SheetCell {
  value?: CellValue
  formula?: string
  note?: string
  format?: string
  style?: string
}

/** A sheet as `Workbook.load` of Lattice reads it. */
export interface SheetData {
  id: string
  name: string
  rows: string[]
  cols: string[]
  cells: (SheetCell & { row: string; col: string })[]
  frozen: { rows: number; cols: number }
  merges: Area[]
  /** The width of each column that does not have the default width, in px. */
  colSizes?: Record<string, number>
  /** The height of each row that does not have the default height, in px. */
  rowSizes?: Record<string, number>
}

/** A workbook as `Workbook.load` of Lattice reads it (`WorkbookDoc`). */
export interface SheetDoc {
  sheets: SheetData[]
  names: { name: string; ref: string }[]
  styles: Record<string, SheetStyle>
}

/** The parts of a Lattice `Sheet` that the collab reads. */
export interface SheetModel {
  readonly id: string
  readonly name: string
  readonly rows: readonly string[]
  readonly cols: readonly string[]
  readonly frozen: { rows: number; cols: number }
  readonly merges: readonly Area[]
  readonly colSizes: Readonly<Record<string, number>>
  readonly rowSizes: Readonly<Record<string, number>>
  cell(row: string, col: string): SheetCell | undefined
  cellsOf(range: RangeRef): Iterable<[string, string]>
}

/** The parts of a Lattice `Workbook` that the collab reads and changes. */
export interface SheetBook {
  readonly sheets: readonly SheetModel[]
  readonly names: Record<string, string>
  readonly styles: ReadonlyMap<string, SheetStyle>
  sheet(id: string): SheetModel
  apply(ops: SheetWireOp[]): Promise<unknown>
}

/** Another user on the sheet (`SheetPeer` of `@ember-lattice/sheet`). */
export interface SheetPeer {
  clientId: string
  name: string
  color: string
  cursor: CellRef | null
  selection: RangeRef | null
  editing: CellRef | null
  seen: number
}

/** `SheetCollab` of `@ember-lattice/sheet` 1.2.0. */
export interface SheetCollab {
  readonly peers: SheetPeer[]
  onPresence: ((peers: SheetPeer[]) => void) | undefined
  onRemote: ((ops: SheetWireOp[]) => void) | undefined
  /** Applies in a row with the same `group` are one undo step (one resize drag of Lattice). */
  apply(ops: SheetWireOp[], options?: { group?: string }): Promise<void>
  undo(): Promise<SheetWireOp[]>
  redo(): Promise<SheetWireOp[]>
  setPresence(state: { cursor: CellRef | null; selection: RangeRef | null }): void
  setEditing(cell: CellRef | null): void
}

/** The collab of `sheetCollab`: a `SheetCollab` that a page can wait for and stop. */
export interface InlaySheetCollab extends SheetCollab {
  /** Resolves when the workbook has each change that arrived. */
  settled(): Promise<void>
  /** Stops the listeners. */
  destroy(): void
}

/** The parts of a Dovetail `DocHandle` that the sheet uses. */
export interface SheetHandle extends KindHandle {
  readonly awareness: PresenceAwareness
}

const RECORDS = 'records:sheet'
const CELLS = 'sheet:cells'
const NOTES = 'sheet:notes'
const FORMATS = 'sheet:formats'
const STYLES = 'sheet:styles'
const SETTINGS = 'sheet:settings'
const CELL_MAPS = [CELLS, NOTES, FORMATS, STYLES] as const

type CellMap = (typeof CELL_MAPS)[number]

const sheetId = (sheet: string) => JSON.stringify(['sheet', sheet])
const axisId = (sheet: string, axis: Axis) => JSON.stringify([axis, sheet])
const lineId = (sheet: string, axis: Axis, id: string) => JSON.stringify([axis, sheet, id])
const cellKey = (sheet: string, row: string, col: string) => JSON.stringify([sheet, row, col])
const frozenKey = (sheet: string) => JSON.stringify(['frozen', sheet])
const sizeKey = (sheet: string, axis: Axis, id: string) => JSON.stringify(['size', sheet, axis, id])
/** The axis of a resize op. */
const sizeAxis = (type: 'resizeCols' | 'resizeRows'): Axis =>
  type === 'resizeCols' ? 'cols' : 'rows'
const nameKey = (name: string) => JSON.stringify(['name', name])
const mergeKey = (sheet: string, area: Area) =>
  JSON.stringify(['merge', sheet, area.start.row, area.start.col, area.end.row, area.end.col])

type Axis = 'rows' | 'cols'

const isObject = (value: JsonValue | undefined): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === 'string')

/** The parts of a stored key, or null for a key that this code did not write. */
function parseKey(key: string): string[] | null {
  try {
    const parts: unknown = JSON.parse(key)
    return isStrings(parts) ? parts : null
  } catch {
    return null
  }
}

function isCellValue(value: JsonValue | undefined): value is CellValue {
  if (value === null || ['number', 'string', 'boolean'].includes(typeof value)) return true
  return isObject(value) && typeof value['error'] === 'string'
}

/** The sheets of the document, in order, with their rows and columns. */
interface Axes {
  sheets: { id: string; name: string; rows: string[]; cols: string[] }[]
  find(sheet: string): { rows: string[]; cols: string[] } | undefined
}

/** The characters that a sheet name of IronCalc and Excel cannot have. */
const BAD_NAME = /[[\]:*?/\\]/g
const MAX_NAME = 31

/**
 * Valid sheet names that are unique without case, in document order, so that each client gives
 * the same names. IronCalc refuses a workbook with a duplicate or a bad name.
 */
function sheetNames(names: readonly string[]): string[] {
  const used = new Set<string>()
  return names.map((raw, index) => {
    const base =
      raw
        .replace(BAD_NAME, '')
        .trim()
        .replace(/^'+|'+$/g, '')
        .slice(0, MAX_NAME)
        .trim() || `Sheet${index + 1}`
    let name = base
    for (let n = 2; used.has(name.toLowerCase()); n++) {
      const tail = ` (${n})`
      name = base.slice(0, MAX_NAME - tail.length) + tail
    }
    used.add(name.toLowerCase())
    return name
  })
}

function readAxes(records: Records): Axes {
  const tree = records.tree()
  const lines = (sheet: string, axis: Axis) =>
    (tree.get(axisId(sheet, axis)) ?? []).flatMap(line =>
      typeof line['key'] === 'string' ? [line['key']] : [],
    )
  const sheets = (tree.get(null) ?? []).flatMap(record => {
    const id = record['sheet']
    const name = record['name']
    if (record['element'] !== 'sheet' || typeof id !== 'string' || typeof name !== 'string')
      return []
    return [{ id, name, rows: lines(id, 'rows'), cols: lines(id, 'cols') }]
  })
  const names = sheetNames(sheets.map(sheet => sheet.name))
  sheets.forEach((sheet, index) => (sheet.name = names[index] ?? sheet.name))
  return { sheets, find: id => sheets.find(sheet => sheet.id === id) }
}

/** The cells of the rectangle `range`, as row and column ids. */
function cellsIn(axes: Axes, range: RangeRef): [string, string][] {
  const sheet = axes.find(range.sheet)
  if (!sheet) return []
  const span = (ids: string[], a: string, b: string) => {
    const [from, to] = [ids.indexOf(a), ids.indexOf(b)].sort((x, y) => x - y)
    return from === undefined || to === undefined || from < 0 ? [] : ids.slice(from, to + 1)
  }
  const rows = span(sheet.rows, range.start.row, range.end.row)
  const cols = span(sheet.cols, range.start.col, range.end.col)
  return rows.flatMap(row => cols.map((col): [string, string] => [row, col]))
}

/** Writes `value` at `key`, or deletes the key for undefined or null. */
function put(map: RecordMap, key: string, value: JsonValue | undefined, origin: unknown) {
  if (value === undefined || value === null) {
    if (map.get(key) !== undefined) map.delete(key, origin)
  } else map.set(key, value, origin)
}

/** Writes the ops into the document of `handle`. `origin` marks the writes. */
export function writeSheetOps(
  handle: KindHandle,
  ops: readonly SheetWireOp[],
  origin?: unknown,
): void {
  const records = new Records(handle.map(RECORDS))
  const map = (name: CellMap | typeof SETTINGS) => handle.map(name)
  for (const op of ops) {
    switch (op.type) {
      case 'setCell': {
        const value: JsonValue | undefined = op.formula
          ? { formula: op.formula }
          : op.value === undefined || op.value === null
            ? undefined
            : { value: op.value }
        put(map(CELLS), cellKey(op.sheet, op.row, op.col), value, origin)
        break
      }
      case 'setNote':
        put(map(NOTES), cellKey(op.sheet, op.row, op.col), op.note, origin)
        break
      case 'setFormat':
      case 'setStyle':
        for (const [row, col] of cellsIn(readAxes(records), op.range)) {
          const key = cellKey(op.range.sheet, row, col)
          if (op.type === 'setFormat') put(map(FORMATS), key, op.format, origin)
          else put(map(STYLES), key, op.style && styleJson(op.style), origin)
        }
        break
      case 'insertRows':
      case 'insertCols': {
        const axis: Axis = op.type === 'insertRows' ? 'rows' : 'cols'
        const parent = axisId(op.sheet, axis)
        const before = op.before === null ? undefined : lineId(op.sheet, axis, op.before)
        for (const id of op.ids) {
          const place = before && records.get(before) ? { parent, before } : { parent }
          records.put({ id: lineId(op.sheet, axis, id), key: id }, place, origin)
        }
        break
      }
      case 'deleteRows':
      case 'deleteCols': {
        const axis: Axis = op.type === 'deleteRows' ? 'rows' : 'cols'
        for (const id of op.ids) {
          if (records.get(lineId(op.sheet, axis, id)))
            records.remove(lineId(op.sheet, axis, id), origin)
        }
        break
      }
      case 'merge':
      case 'unmerge': {
        const key = mergeKey(op.range.sheet, op.range)
        put(map(SETTINGS), key, op.type === 'merge' ? true : undefined, origin)
        break
      }
      case 'freeze':
        put(map(SETTINGS), frozenKey(op.sheet), { rows: op.rows, cols: op.cols }, origin)
        break
      case 'resizeCols':
      case 'resizeRows':
        // Each line has its own key: two people that resize two lines both keep their size.
        for (const [id, size] of Object.entries(op.sizes))
          put(map(SETTINGS), sizeKey(op.sheet, sizeAxis(op.type), id), size, origin)
        break
      case 'setName':
        put(map(SETTINGS), nameKey(op.name), op.ref, origin)
        break
      case 'addSheet':
        records.put(
          { id: sheetId(op.id), element: 'sheet', sheet: op.id, name: op.name },
          {},
          origin,
        )
        for (const axis of ['rows', 'cols'] as const) {
          const parent = axisId(op.id, axis)
          records.put({ id: parent, element: axis }, { parent: sheetId(op.id) }, origin)
          for (const id of op[axis]) {
            records.put({ id: lineId(op.id, axis, id), key: id }, { parent }, origin)
          }
        }
        break
      case 'removeSheet':
        if (records.get(sheetId(op.id))) records.remove(sheetId(op.id), origin)
        break
      case 'renameSheet':
        if (records.get(sheetId(op.id))) records.patch(sheetId(op.id), { name: op.name }, origin)
        break
    }
  }
}

/** The fields of the cell at `key` from the four cell maps, with the style as JSON. */
function readCell(
  handle: KindHandle,
  key: string,
): Omit<SheetCell, 'style'> & { style?: SheetStyle } {
  const cell: Omit<SheetCell, 'style'> & { style?: SheetStyle } = {}
  const stored = handle.map(CELLS).get(key)
  if (isObject(stored)) {
    if (typeof stored['formula'] === 'string') cell.formula = stored['formula']
    else if (isCellValue(stored['value'])) cell.value = stored['value']
  }
  const note = handle.map(NOTES).get(key)
  if (typeof note === 'string') cell.note = note
  const format = handle.map(FORMATS).get(key)
  if (typeof format === 'string') cell.format = format
  const style = handle.map(STYLES).get(key)
  if (isObject(style)) cell.style = cleanStyle(style)
  return cell
}

/** A defined name that IronCalc takes: not a cell reference such as `A1` or `R1C1`. */
const NAME = /^[A-Za-z_\\][A-Za-z0-9_.\\]*$/
const REFERENCE = /^(?:[A-Za-z]{1,3}\d+|[Rr]\d*[Cc]?\d*)$/
const validName = (name: string) => NAME.test(name) && !REFERENCE.test(name)

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, Math.trunc(value)))

/** A size that a peer can store. `fitSize` of Lattice puts it in the limits of its grid. */
const isSize = (value: JsonValue | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0

/** The sizes of the lines in `ids`, or undefined when there is none. */
function sizesOf(
  sizes: Record<string, number> | undefined,
  ids: ReadonlySet<string>,
): Record<string, number> | undefined {
  const kept = Object.entries(sizes ?? {}).filter(([id]) => ids.has(id))
  return kept.length ? Object.fromEntries(kept) : undefined
}

/** The frozen panes, the names and the merges in `sheet:settings`. */
function readSettings(handle: KindHandle) {
  const frozen = new Map<string, { rows: number; cols: number }>()
  const names = new Map<string, string>()
  const merges = new Map<string, Area[]>()
  const sizes = new Map<string, Record<Axis, Record<string, number>>>()
  for (const [key, value] of handle.map(SETTINGS).entries()) {
    const parts = parseKey(key)
    if (!parts) continue
    const [what, a, ...rest] = parts
    if (what === 'frozen' && a !== undefined && isObject(value)) {
      const { rows, cols } = value
      if (typeof rows === 'number' && typeof cols === 'number') frozen.set(a, { rows, cols })
    } else if (what === 'size' && a !== undefined && rest.length === 2 && isSize(value)) {
      const [axis, id = ''] = rest
      if (axis !== 'rows' && axis !== 'cols') continue
      const sheet = sizes.get(a) ?? { rows: {}, cols: {} }
      // The limits of Lattice: the workbook keeps the same size, so no diff sends it again.
      sheet[axis][id] = fitSize(axis === 'cols' ? 'col' : 'row', value)
      sizes.set(a, sheet)
    } else if (what === 'name' && a !== undefined && typeof value === 'string') {
      names.set(a, value)
    } else if (what === 'merge' && a !== undefined && value === true && rest.length === 4) {
      const [r1 = '', c1 = '', r2 = '', c2 = ''] = rest
      merges.set(a, [
        ...(merges.get(a) ?? []),
        { start: { row: r1, col: c1 }, end: { row: r2, col: c2 } },
      ])
    }
  }
  // Sorted, then one name for each spelling without case, so each client keeps the same one.
  const unique = new Map<string, [string, string]>()
  for (const name of [...names.keys()].sort()) {
    const ref = names.get(name)
    if (ref !== undefined && validName(name) && !unique.has(name.toLowerCase()))
      unique.set(name.toLowerCase(), [name, ref])
  }
  return { frozen, names: new Map(unique.values()), merges, sizes }
}

/**
 * The document as a Lattice `WorkbookDoc`. A cell, a merge or a frozen pane of a row, a column or
 * a sheet that is not there is not in it.
 */
export function readSheet(handle: KindHandle): SheetDoc {
  const axes = readAxes(new Records(handle.map(RECORDS)))
  const settings = readSettings(handle)
  const styles: Record<string, SheetStyle> = {}
  const styleIds = new Map<string, string>()
  const keys = new Set(
    CELL_MAPS.flatMap(name =>
      handle
        .map(name)
        .entries()
        .map(([key]) => key),
    ),
  )
  const sheets = axes.sheets.map((sheet): SheetData => {
    const rows = new Set(sheet.rows)
    const cols = new Set(sheet.cols)
    const rowIndex = new Map(sheet.rows.map((id, index) => [id, index]))
    const colIndex = new Map(sheet.cols.map((id, index) => [id, index]))
    const cells = [...keys]
      .flatMap(key => {
        const parts = parseKey(key)
        if (!parts || parts.length !== 3) return []
        const [id, row = '', col = ''] = parts
        if (id !== sheet.id || !rows.has(row) || !cols.has(col)) return []
        const { style, ...fields } = readCell(handle, key)
        const cell: SheetData['cells'][number] = { row, col, ...fields }
        if (style) {
          const json = JSON.stringify(style)
          const styleId = styleIds.get(json) ?? `s${styleIds.size + 1}`
          styleIds.set(json, styleId)
          styles[styleId] = style
          cell.style = styleId
        }
        return [cell]
      })
      .sort((a, b) => {
        const row = (rowIndex.get(a.row) ?? 0) - (rowIndex.get(b.row) ?? 0)
        return row || (colIndex.get(a.col) ?? 0) - (colIndex.get(b.col) ?? 0)
      })
    const inSheet = (area: Area) =>
      [area.start.row, area.end.row].every(id => rows.has(id)) &&
      [area.start.col, area.end.col].every(id => cols.has(id))
    const frozen = settings.frozen.get(sheet.id) ?? { rows: 0, cols: 0 }
    const sizes = settings.sizes.get(sheet.id)
    const colSizes = sizesOf(sizes?.cols, cols)
    const rowSizes = sizesOf(sizes?.rows, rows)
    return {
      ...sheet,
      ...(colSizes && { colSizes }),
      ...(rowSizes && { rowSizes }),
      cells,
      frozen: {
        rows: clamp(frozen.rows, sheet.rows.length),
        cols: clamp(frozen.cols, sheet.cols.length),
      },
      merges: (settings.merges.get(sheet.id) ?? []).filter(inSheet),
    }
  })
  const names = [...settings.names].map(([name, ref]) => ({ name, ref }))
  return { sheets, names, styles }
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
const sameArea = (a: Area, b: Area) =>
  a.start.row === b.start.row &&
  a.start.col === b.start.col &&
  a.end.row === b.end.row &&
  a.end.col === b.end.col

/** The op if it fits the workbook now, else null (the rules of `CollabSession` of Lattice). */
function fits(book: SheetBook, op: SheetWireOp): SheetWireOp | null {
  const sheet = (id: string) => book.sheets.find(s => s.id === id)
  const has = (s: SheetModel | undefined, row: string, col: string) =>
    !!s && s.rows.includes(row) && s.cols.includes(col)
  switch (op.type) {
    case 'setCell':
    case 'setNote':
      return has(sheet(op.sheet), op.row, op.col) ? op : null
    case 'freeze':
      return sheet(op.sheet) ? op : null
    case 'resizeCols':
    case 'resizeRows': {
      const ids = sheet(op.sheet)?.[sizeAxis(op.type)]
      const live = Object.entries(op.sizes).filter(([id]) => ids?.includes(id))
      return live.length ? { ...op, sizes: Object.fromEntries(live) } : null
    }
    case 'insertRows':
    case 'insertCols': {
      const s = sheet(op.sheet)
      const ids = op.type === 'insertRows' ? s?.rows : s?.cols
      if (!ids || op.ids.some(id => ids.includes(id))) return null
      return op.before === null || ids.includes(op.before) ? op : null
    }
    case 'deleteRows':
    case 'deleteCols': {
      const s = sheet(op.sheet)
      const ids = op.type === 'deleteRows' ? s?.rows : s?.cols
      const live = op.ids.filter(id => ids?.includes(id))
      return live.length ? { ...op, ids: live } : null
    }
    case 'setFormat':
    case 'setStyle':
    case 'merge':
    case 'unmerge': {
      const s = sheet(op.range.sheet)
      return has(s, op.range.start.row, op.range.start.col) &&
        has(s, op.range.end.row, op.range.end.col)
        ? op
        : null
    }
    case 'setName':
      return op
    case 'addSheet':
      return sheet(op.id) ? null : op
    case 'removeSheet':
      return sheet(op.id) && book.sheets.length > 1 ? op : null
    case 'renameSheet':
      return sheet(op.id) ? op : null
  }
}

/** The ops that undo `op` on the workbook before `op` (the rules of `CollabSession`). */
function inverseOf(book: SheetBook, op: SheetWireOp): SheetWireOp[] {
  switch (op.type) {
    case 'setNote':
      return [{ ...op, note: book.sheet(op.sheet).cell(op.row, op.col)?.note ?? null }]
    case 'freeze':
      return [{ type: 'freeze', sheet: op.sheet, ...book.sheet(op.sheet).frozen }]
    case 'resizeCols':
    case 'resizeRows': {
      const model = book.sheet(op.sheet)
      const now = op.type === 'resizeCols' ? model.colSizes : model.rowSizes
      const sizes = Object.fromEntries(Object.keys(op.sizes).map(id => [id, now[id] ?? null]))
      return [{ type: op.type, sheet: op.sheet, sizes }]
    }
    case 'setCell': {
      const cell = book.sheet(op.sheet).cell(op.row, op.col)
      const back: SheetWireOp = { type: 'setCell', sheet: op.sheet, row: op.row, col: op.col }
      if (cell?.formula) back.formula = cell.formula
      else if (cell?.value !== undefined) back.value = cell.value
      return [back]
    }
    case 'insertRows':
      return [{ type: 'deleteRows', sheet: op.sheet, ids: op.ids }]
    case 'insertCols':
      return [{ type: 'deleteCols', sheet: op.sheet, ids: op.ids }]
    case 'merge':
    case 'unmerge': {
      const merged = book.sheet(op.range.sheet).merges.some(m => sameArea(m, op.range))
      if (op.type === 'merge') return merged ? [] : [{ type: 'unmerge', range: op.range }]
      return merged ? [{ type: 'merge', range: op.range }] : []
    }
    case 'setFormat':
    case 'setStyle': {
      const sheet = book.sheet(op.range.sheet)
      return [...sheet.cellsOf(op.range)].map(([row, col]): SheetWireOp => {
        const range = { sheet: sheet.id, start: { row, col }, end: { row, col } }
        const cell = sheet.cell(row, col)
        if (op.type === 'setFormat')
          return { type: 'setFormat', range, format: cell?.format ?? null }
        return {
          type: 'setStyle',
          range,
          style: (cell?.style && book.styles.get(cell.style)) || null,
        }
      })
    }
    case 'setName':
      return [{ type: 'setName', name: op.name, ref: book.names[op.name] ?? null }]
    case 'addSheet':
      return [{ type: 'removeSheet', id: op.id }]
    case 'renameSheet':
      return [{ type: 'renameSheet', id: op.id, name: book.sheet(op.id).name }]
    case 'deleteRows':
    case 'deleteCols':
    case 'removeSheet':
      // shortcut: a delete cannot be undone, as in `CollabSession` of Lattice.
      return []
  }
}

/** The ops that insert the lines of `next` that `current` does not have, each in its place. */
function inserts(
  sheet: string,
  axis: Axis,
  current: readonly string[],
  next: string[],
): SheetWireOp[] {
  const have = new Set(current)
  const ops: SheetWireOp[] = []
  // From the end: the line after each new line is already in the workbook, or is inserted first.
  for (let i = next.length - 1; i >= 0; i--) {
    const id = next[i]
    if (id === undefined || have.has(id)) continue
    const before = next.slice(i + 1).find(line => have.has(line)) ?? null
    ops.push({ type: axis === 'rows' ? 'insertRows' : 'insertCols', sheet, ids: [id], before })
    have.add(id)
  }
  return ops
}

/** The ops that make one cell of the workbook equal to the document. */
function cellOps(
  handle: KindHandle,
  book: SheetBook,
  maps: ReadonlySet<CellMap>,
  sheet: string,
  row: string,
  col: string,
): SheetWireOp[] {
  const stored = readCell(handle, cellKey(sheet, row, col))
  const cell = book.sheets.find(s => s.id === sheet)?.cell(row, col)
  const range = { sheet, start: { row, col }, end: { row, col } }
  const ops: SheetWireOp[] = []
  if (
    maps.has(CELLS) &&
    (stored.formula !== cell?.formula || (!stored.formula && !sameJson(stored.value, cell?.value)))
  ) {
    const op: SheetWireOp = { type: 'setCell', sheet, row, col }
    if (stored.formula) op.formula = stored.formula
    else if (stored.value !== undefined) op.value = stored.value
    ops.push(op)
  }
  if (maps.has(NOTES) && (stored.note ?? null) !== (cell?.note ?? null)) {
    ops.push({ type: 'setNote', sheet, row, col, note: stored.note ?? null })
  }
  if (maps.has(FORMATS) && (stored.format ?? null) !== (cell?.format ?? null)) {
    ops.push({ type: 'setFormat', range, format: stored.format ?? null })
  }
  const style = cell?.style ? book.styles.get(cell.style) : undefined
  if (maps.has(STYLES) && !sameJson(stored.style, style)) {
    ops.push({ type: 'setStyle', range, style: stored.style ?? null })
  }
  return ops
}

const ALL_CELL_MAPS: ReadonlySet<CellMap> = new Set(CELL_MAPS)

/**
 * The ops that bring the document into the workbook: the sheets, the lines and the settings that
 * differ, and the cells of the keys in `changed`. The other cells are not compared, because
 * `Workbook.apply` changes them itself (a deleted row changes the formulas that refer to it).
 */
function remoteOps(
  handle: KindHandle,
  book: SheetBook,
  changed: Map<string, Set<CellMap>>,
): SheetWireOp[] {
  const doc = readSheet(handle)
  const adds: SheetWireOp[] = []
  const cells: SheetWireOp[] = []
  const settings: SheetWireOp[] = []
  const deletes: SheetWireOp[] = []
  const touched = new Map(changed)
  const touch = (sheet: string, row: string, col: string) =>
    touched.set(cellKey(sheet, row, col), new Set(ALL_CELL_MAPS))
  for (const sheet of doc.sheets) {
    const model = book.sheets.find(s => s.id === sheet.id)
    if (!model) {
      adds.push({
        type: 'addSheet',
        id: sheet.id,
        name: sheet.name,
        rows: sheet.rows,
        cols: sheet.cols,
      })
      for (const cell of sheet.cells) touch(sheet.id, cell.row, cell.col)
    } else {
      if (model.name !== sheet.name)
        adds.push({ type: 'renameSheet', id: sheet.id, name: sheet.name })
      for (const axis of ['rows', 'cols'] as const) {
        const added = inserts(sheet.id, axis, model[axis], sheet[axis])
        adds.push(...added)
        const next = new Set(sheet[axis])
        const gone = model[axis].filter(id => !next.has(id))
        if (gone.length) {
          deletes.push({
            type: axis === 'rows' ? 'deleteRows' : 'deleteCols',
            sheet: sheet.id,
            ids: gone,
          })
        }
        // The cells of a new line can arrive before the line.
        if (added.length) {
          const fresh = new Set(added.flatMap(op => ('ids' in op ? op.ids : [])))
          for (const cell of sheet.cells) {
            if (fresh.has(axis === 'rows' ? cell.row : cell.col))
              touch(sheet.id, cell.row, cell.col)
          }
        }
      }
    }
    for (const type of ['resizeCols', 'resizeRows'] as const) {
      const now = (type === 'resizeCols' ? model?.colSizes : model?.rowSizes) ?? {}
      const next = (type === 'resizeCols' ? sheet.colSizes : sheet.rowSizes) ?? {}
      const sizes: Record<string, number | null> = {}
      for (const id of new Set([...Object.keys(now), ...Object.keys(next)])) {
        if (now[id] !== next[id]) sizes[id] = next[id] ?? null
      }
      if (Object.keys(sizes).length) settings.push({ type, sheet: sheet.id, sizes })
    }
    const frozen = model?.frozen ?? { rows: 0, cols: 0 }
    if (!sameJson(frozen, sheet.frozen))
      settings.push({ type: 'freeze', sheet: sheet.id, ...sheet.frozen })
    const merges = model?.merges ?? []
    for (const area of sheet.merges) {
      if (!merges.some(m => sameArea(m, area)))
        settings.push({ type: 'merge', range: { sheet: sheet.id, ...area } })
    }
    for (const area of merges) {
      if (!sheet.merges.some(m => sameArea(m, area))) {
        settings.push({
          type: 'unmerge',
          range: { sheet: sheet.id, start: area.start, end: area.end },
        })
      }
    }
  }
  const lines = new Map(
    doc.sheets.map(sheet => [sheet.id, { rows: new Set(sheet.rows), cols: new Set(sheet.cols) }]),
  )
  for (const model of book.sheets) {
    if (!lines.has(model.id)) deletes.push({ type: 'removeSheet', id: model.id })
  }
  const names = new Map(doc.names.map(({ name, ref }) => [name, ref]))
  for (const [name, ref] of names) {
    if (book.names[name] !== ref) settings.push({ type: 'setName', name, ref })
  }
  for (const name of Object.keys(book.names)) {
    if (!names.has(name)) settings.push({ type: 'setName', name, ref: null })
  }
  for (const [key, maps] of touched) {
    const parts = parseKey(key)
    if (!parts || parts.length !== 3) continue
    const [sheet = '', row = '', col = ''] = parts
    const sheetLines = lines.get(sheet)
    if (!sheetLines?.rows.has(row) || !sheetLines.cols.has(col)) continue
    cells.push(...cellOps(handle, book, maps, sheet, row, col))
  }
  return [...adds, ...cells, ...settings, ...deletes]
}

/** A cell position from JSON, or null. */
function readCellRef(value: JsonValue | undefined): CellRef | null {
  if (!isObject(value)) return null
  const { sheet, row, col } = value
  return typeof sheet === 'string' && typeof row === 'string' && typeof col === 'string'
    ? { sheet, row, col }
    : null
}

/** A range from JSON, or null. */
function readRange(value: JsonValue | undefined): RangeRef | null {
  if (!isObject(value) || typeof value['sheet'] !== 'string') return null
  const start = readCellRef({
    ...(isObject(value['start']) ? value['start'] : {}),
    sheet: value['sheet'],
  })
  const end = readCellRef({
    ...(isObject(value['end']) ? value['end'] : {}),
    sheet: value['sheet'],
  })
  if (!start || !end) return null
  return {
    sheet: value['sheet'],
    start: { row: start.row, col: start.col },
    end: { row: end.row, col: end.col },
  }
}

/** The sheet presence of a peer, from the view that it writes. */
function readPresence(
  value: JsonValue,
): Pick<SheetPeer, 'cursor' | 'selection' | 'editing'> | null {
  if (!isObject(value) || !isObject(value['sheet'])) return null
  const presence = value['sheet']
  return {
    cursor: readCellRef(presence['cursor']),
    selection: readRange(presence['selection']),
    editing: readCellRef(presence['editing']),
  }
}

/**
 * A `SheetCollab` of `@ember-lattice/sheet` on the sheet document of `handle`. Give it the
 * workbook of the `LatticeSheet`, loaded from `readSheet(handle)`. A local op changes the
 * workbook and the document; a change of a peer comes to the workbook and to `onRemote`.
 * Presence is the view of the Inlay presence (`{ sheet: { cursor, selection, editing } }`).
 */
export function sheetCollab(
  handle: SheetHandle,
  book: SheetBook,
  options: { now?: () => number; onError?: (error: unknown) => void } = {},
): InlaySheetCollab {
  const now = options.now ?? Date.now
  const onError = options.onError ?? ((error: unknown) => console.error(error))
  const origin = Symbol('sheetCollab')
  const undoStack: SheetWireOp[][] = []
  const redoStack: SheetWireOp[][] = []
  let queue: Promise<unknown> = Promise.resolve()
  let changed = new Map<string, Set<CellMap>>()
  let scheduled = false
  /** The group of the last apply: Lattice gives each op of one resize drag the same group. */
  let group: string | undefined
  let me: Pick<SheetPeer, 'cursor' | 'selection' | 'editing'> = {
    cursor: null,
    selection: null,
    editing: null,
  }
  /** Runs `work` after the work before it, so a diff never reads a workbook in an apply. */
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const next = queue.then(work)
    queue = next.catch(() => undefined)
    return next
  }

  const readPeers = (): SheetPeer[] =>
    views(handle.awareness).flatMap(peer => {
      const presence = readPresence(peer.value)
      if (!presence) return []
      return [
        {
          clientId: peer.clientId,
          name: peer.user.name,
          color: peer.user.color,
          ...presence,
          seen: now(),
        },
      ]
    })

  async function local(
    ops: readonly SheetWireOp[],
    history: SheetWireOp[][],
  ): Promise<SheetWireOp[]> {
    const applied: SheetWireOp[] = []
    const inverse: SheetWireOp[] = []
    for (const op of ops) {
      const fit = fits(book, op)
      if (!fit) continue
      inverse.unshift(...inverseOf(book, fit))
      await book.apply([fit])
      writeSheetOps(handle, [fit], origin)
      applied.push(fit)
    }
    if (applied.length) history.push(inverse)
    return applied
  }

  function step(from: SheetWireOp[][], to: SheetWireOp[][]): Promise<SheetWireOp[]> {
    return serial(async () => {
      group = undefined
      while (from.length) {
        const ops = from.pop()
        if (!ops?.length) continue
        return local(ops, to)
      }
      return []
    })
  }

  function schedule(): void {
    if (scheduled) return
    scheduled = true
    void serial(async () => {
      scheduled = false
      const keys = changed
      changed = new Map()
      try {
        keepOneSheet()
        const ops = remoteOps(handle, book, keys)
        if (!ops.length) return
        await book.apply(ops)
        collab.onRemote?.(ops)
      } catch (error) {
        onError(error)
      }
    })
  }

  /**
   * Two peers can each remove a different sheet, so the merged document has no sheet. Each peer
   * then writes the same new sheet, and the writes merge into one.
   */
  function keepOneSheet(): void {
    if (book.sheets.length === 0 || readAxes(new Records(handle.map(RECORDS))).sheets.length) return
    const ids = (prefix: string, count: number) =>
      Array.from({ length: count }, (_, index) => `${prefix}${index + 1}`)
    writeSheetOps(
      handle,
      [{ type: 'addSheet', id: 'sheet', name: 'Sheet1', rows: ids('r', 20), cols: ids('c', 8) }],
      origin,
    )
  }

  /** Each cell of the document, so the first diff finds the changes that came in the load. */
  function changeAll(): void {
    for (const name of CELL_MAPS) {
      for (const [key] of handle.map(name).entries()) changed.set(key, new Set(ALL_CELL_MAPS))
    }
    schedule()
  }

  const stops = [
    ...CELL_MAPS.map(name =>
      handle.map(name).onChange((keys, from) => {
        if (from === origin) return
        for (const key of keys) changed.set(key, new Set([...(changed.get(key) ?? []), name]))
        schedule()
      }),
    ),
    ...[RECORDS, SETTINGS].map(name =>
      handle.map(name).onChange((_keys, from) => {
        if (from !== origin) schedule()
      }),
    ),
    handle.awareness.onChange(() => {
      collab.peers = readPeers()
      collab.onPresence?.(collab.peers)
    }),
  ]

  const cellJson = (ref: CellRef | null): JsonValue =>
    ref && { sheet: ref.sheet, row: ref.row, col: ref.col }
  const rangeJson = (ref: RangeRef | null): JsonValue =>
    ref && { sheet: ref.sheet, start: { ...ref.start }, end: { ...ref.end } }
  const writePresence = () =>
    handle.awareness.setLocalStateField('view', {
      sheet: {
        cursor: cellJson(me.cursor),
        selection: rangeJson(me.selection),
        editing: cellJson(me.editing),
      },
    })

  const collab: InlaySheetCollab & { peers: SheetPeer[] } = {
    peers: readPeers(),
    onPresence: undefined,
    onRemote: undefined,
    apply: (ops, options = {}) =>
      serial(async () => {
        // A later apply of a group keeps the undo step of its first apply, with the old size.
        const same = options.group !== undefined && options.group === group
        const applied = await local(ops, same ? [] : undoStack)
        if (!applied.length) return
        redoStack.length = 0
        group = options.group
      }),
    undo: () => step(undoStack, redoStack),
    redo: () => step(redoStack, undoStack),
    setPresence(state) {
      me = { ...me, cursor: state.cursor, selection: state.selection }
      writePresence()
    },
    setEditing(cell) {
      me = { ...me, editing: cell }
      writePresence()
    },
    settled: () => serial(() => Promise.resolve()),
    destroy: () => stops.forEach(stop => stop()),
  }
  changeAll()
  return collab
}
