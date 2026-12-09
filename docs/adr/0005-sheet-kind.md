# 0005: The sheet kind on records

Status: accepted (2026-12-08). The user decided on 2026-12-08, through the coordinator of the
demos program, that sheets move into Inlay as a 9th kind. Work item I16 built it. G17 of
[the plan](../plan.md) records the decision.

## Context

The Sheets PRD ("Co-edited Sheets", `docs/handoff/MASTER-PLAN.md`) put sheets in Dovetail, on a
`SharedList` and the engine capability `sheet` (Yjs only). Inlay is the package for co-edited
documents, so the client part of sheets moves here. The Lattice sheet (`@ember-lattice/sheet`
1.2.0) takes a `SheetCollab` (`@collab`): `apply`, `onRemote`, `undo`, `redo`, `peers`,
`onPresence`, `setPresence` and `setEditing`.

## Decisions

- **The kind.** `sheet` is the 9th kind of the registry. `openDoc(handle, 'sheet')` gives the
  handle, as for code, because a sheet uses several maps. It needs no engine capability.
- **The entry.** The code is the entry `@inlay-ts/lattice/sheet` of the Lattice binding. A new package needs a reference in the root `tsconfig.json`, which is a shared
  file. `@ember-lattice/sheet` is an optional peer, so a user of the board does not need it. The
  types are structural, so the entry has no runtime import of Lattice.
- **The layout.**
  - The sheets, the rows and the columns are records of `records:sheet`. A sheet record has a
    record for each axis, and each row or column is a child of its axis record. Two rows that two
    people insert at the same place both stay, in one order. The rows of one insert keep their
    order, but a row of a different person can go between them.
  - Each field of a cell is its own key in its own map: `sheet:cells` (the value or the formula),
    `sheet:notes`, `sheet:formats` and `sheet:styles`. The key is `[sheet, row, col]` as JSON. Two
    people who write two fields of one cell keep both. For one field, the last write wins.
  - The frozen panes, the names and the merges are keys of `sheet:settings`.
  - The width of each column and the height of each row (I23) are keys of `sheet:settings`:
    `['size', sheet, 'cols' or 'rows', id]`. Each line has its own key, so two people who resize
    two columns both keep their size. For one line, the last write wins. `readSheet` gives only
    the sizes that are not the default (`colSizes` and `rowSizes`).
  - `readSheet` skips a cell, a merge or a frozen pane of a row, a column or a sheet that is not
    there. A delete and an edit at the same time converge.
- **The collab.** `sheetCollab(handle, workbook)`:
  - A local op must fit the workbook (the rules of `CollabSession` of Lattice). The collab
    applies it to the workbook and writes it to the document. Undo and redo apply the inverse ops.
    A delete of rows, columns or a sheet has no inverse, as in `CollabSession`.
  - Lattice sends a resize while the drag goes on, about ten times each second, so the peer sees
    the size change before the drag ends. Lattice gives each op of one drag the same `group`
    (`apply(ops, { group })`): applies in a row with one group are one undo step, which goes back
    to the size before the drag. `readSheet` puts each size in the limits of Lattice (`fitSize`),
    so the workbook and the document keep the same size.
  - A remote change gives ops to the workbook and to `onRemote`: the sheets, the rows, the
    columns and the settings that differ, and the cells of the keys that changed. The collab does
    not compare the other cells, because `Workbook.apply` changes them itself (a deleted row
    changes the formulas that refer to it).
  - One promise queue runs the local and the remote applies in order.
  - Presence is the `view` field of the Inlay presence: `{ sheet: { cursor, selection, editing } }`.
    The name and the color come from the `user` field.
- **Formulas.** The formulas compute in the workbook of each client (IronCalc in a worker in the
  story and the demo). The document keeps the formulas. Each client computes the values.
- **Out of scope.** Offline sheets, versions, cell comments, activity events, XLSX and CSV import
  and export, and the benchmarks are I17 to I22. The server routes stay in Dovetail.

## Consequences

- Sheets work on Yjs, Loro and Automerge, with no new engine capability.
- A paste of many cells writes one update for each cell, because a `DocHandle` has no
  transaction. The relay limit is 150 frames each second.
- The plan of Dovetail D6 and D8 (a `SharedList` sheet) is replaced for Inlay. Dovetail keeps its
  `SharedList` for other uses.
