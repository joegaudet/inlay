// Whiteboards on each engine (FR-6): each node is its own record of `records:whiteboard`, so a
// drag of one node and a label change of a different node merge.
import { afterEach, describe, expect, it } from 'vitest'
import { createDoc, openDoc } from '@inlay-ts/core'
import { splineSync } from '@inlay-ts/spline'
import type { DocEngine, DocHandle } from '@dovetail-ts/crdt'
import { sync } from '../src/index.ts'

/** Runs the whiteboard tests on the documents of `engine`. */
export function whiteboardSuite(engine: () => DocEngine): void {
  const open: DocHandle[] = []
  afterEach(() => {
    for (const handle of open.splice(0)) handle.destroy()
  })

  describe('whiteboards', () => {
    it('keep a drag and a label change of two nodes at the same time (FR-6)', () => {
      const ana = engine().create()
      open.push(ana)
      createDoc(ana, 'whiteboard')
      splineSync(openDoc(ana, 'whiteboard')).onNodesChange(
        ['n', 'm'].map(id => ({
          type: 'add' as const,
          id,
          item: { id, position: { x: 0, y: 0 }, data: { label: id } },
        })),
      )
      const ben = engine().load(ana.snapshot())
      open.push(ben)
      const anas = splineSync(openDoc(ana, 'whiteboard'))
      const bens = splineSync(openDoc(ben, 'whiteboard'))
      anas.onNodesChange([{ type: 'position', id: 'n', position: { x: 80, y: 40 } }])
      bens.onNodesChange([{ type: 'data', id: 'm', data: { label: 'Label of Ben' } }])
      sync(ana, ben)
      for (const board of [anas, bens]) {
        expect(board.nodes()).toEqual([
          { id: 'n', position: { x: 80, y: 40 }, data: { label: 'n' } },
          { id: 'm', position: { x: 0, y: 0 }, data: { label: 'Label of Ben' } },
        ])
      }
    })
  })
}
