import { module, test } from 'qunit'
import type { DocHandle } from '@dovetail-ts/crdt'
import { createHandle, PaneHandles } from 'docs-app/demos/room'

/** A handle that records its destroy in `destroyed`. */
async function handle(destroyed: DocHandle[]): Promise<DocHandle> {
  const made = await createHandle('yjs')
  const destroy = made.destroy.bind(made)
  made.destroy = () => {
    destroyed.push(made)
    destroy()
  }
  return made
}

module('Unit | PaneHandles', function () {
  test('destroys the handles that it replaces, and the last ones at the end', async function (assert) {
    const destroyed: DocHandle[] = []
    const [a, b, c, d] = await Promise.all([1, 2, 3, 4].map(() => handle(destroyed)))
    const panes = new PaneHandles()
    panes.replace([a, b].flatMap(h => (h ? [h] : [])))
    assert.deepEqual(destroyed, [])
    panes.replace([c, d].flatMap(h => (h ? [h] : [])))
    assert.deepEqual(destroyed, [a, b])
    panes.replace()
    assert.deepEqual(destroyed, [a, b, c, d])
  })
})
