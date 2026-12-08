// The demo of the sheet (work item I16): the room of the page and two Lattice sheets.
import type { DocHandle } from '@dovetail-ts/crdt'
import { createDoc } from '@inlay-ts/core'
import { writeSheetOps } from '@inlay-ts/lattice/sheet'
import DemoRoom from './room.gts'
import { budgetOps, SheetPane } from './sheet-pane.gts'

function seedSheet(handle: DocHandle): void {
  createDoc(handle, 'sheet')
  writeSheetOps(handle, budgetOps())
}

export const SheetDemo = <template>
  <DemoRoom @kind='sheet' @seed={{seedSheet}} as |handle name|>
    <SheetPane @handle={{handle}} @label='Sheet of {{name}}' />
  </DemoRoom>
</template>
