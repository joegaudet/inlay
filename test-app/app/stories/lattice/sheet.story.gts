// Two Lattice sheets on one sheet document: Ana and Ben each have a Yjs document, and the two
// documents send each update and each awareness state to the other, as a room does. Each field
// of each cell is its own key, and IronCalc computes the formulas (work item I16).
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, pipeAwareness, sync } from '@inlay-ts/conformance'
import { createDoc } from '@inlay-ts/core'
import { writeSheetOps } from '@inlay-ts/lattice/sheet'
import Surface from '../ember/surface.gts'
import { budgetOps, SheetPane } from './sheet-pane.gts'

const engine = yjsEngine()
const ana = engine.create()
const ben = engine.create()
createDoc(ana, 'sheet')
writeSheetOps(ana, budgetOps())
sync(ana, ben)
pipe(ana, ben)
pipeAwareness(ana.awareness, ben.awareness)
ana.awareness.setLocalStateField('user', { id: 'ana', name: 'Ana', color: '#1d4ed8' })
ben.awareness.setLocalStateField('user', { id: 'ben', name: 'Ben', color: '#b91c1c' })

export const story = { name: 'Inlay/Sheet/Two sheets' }

export const template = <template>
  <Surface @title="Type in a cell of one sheet: the value and the totals change in the other.">
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem">
      <SheetPane @handle={{ana}} @label="Sheet of Ana" />
      <SheetPane @handle={{ben}} @label="Sheet of Ben" />
    </div>
  </Surface>
</template>
