// The samples of kinds/index.md and kinds/presence.md. Each region is a code block of a page,
// and tests/unit/samples-test.ts checks that the page shows the code that runs here.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import {
  createDoc,
  KindError,
  MemoryAwareness,
  MemoryMap,
  openDoc,
  setSelection,
} from '@inlay-ts/core'
import type { RecordMap } from '@inlay-ts/core'
import { PresenceRing } from '@inlay-ts/ember'
import { InlayHarness, PresenceRingHarness } from '@inlay-ts/test-support'
import { testId } from '@harnessed-ts/core'

/** A document in memory with the maps of a Dovetail `DocHandle`, on an engine with Tiptap. */
function memoryDoc() {
  const maps = new Map<string, RecordMap>()
  return {
    engine: { name: 'memory', capabilities: { tiptap: true } },
    map(name: string): RecordMap {
      const map = maps.get(name) ?? new MemoryMap()
      maps.set(name, map)
      return map
    },
  }
}

module('Guide | kinds', function (hooks) {
  setupRenderingTest(hooks)

  test('createDoc writes the kind, and openDoc checks it', async function () {
    const handle = memoryDoc()
    const pollHandle = memoryDoc()
    createDoc(pollHandle, 'poll')
    // #region create
    const outline = createDoc(handle, 'outline')
    outline.put({ id: 'c1', title: 'Write the PRD' })
    // #endregion
    // #region open
    const same = openDoc(handle, 'outline')
    same.get('c1') // { id: 'c1', title: 'Write the PRD', rank: 'V', parent: null }
    // #endregion
    const message = (() => {
      try {
        // #region wrong-kind
        openDoc(pollHandle, 'board') // throws KindError: The document is a "poll", not a "board".
        // #endregion
        return ''
      } catch (error) {
        return error instanceof KindError ? error.message : ''
      }
    })()
    const title = String(same.get('c1')?.['title'])
    await render(
      <template>
        <p data-test-title>{{title}}</p>
        <p data-test-error>{{message}}</p>
      </template>,
    )
    await InlayHarness.at(ember(), testId('title')).text.should.equal('Write the PRD')
    await InlayHarness.at(ember(), testId('error')).text.should.equal(
      'The document is a "poll", not a "board".',
    )
  })

  test('a presence ring shows who selects a record', async function () {
    const awareness = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    awareness.peer('ben', {
      user: { id: 'ben', name: 'Ben', color: '#b91c1c' },
      selection: { kind: 'outline', ids: ['plan'] },
    })
    // #region select
    setSelection(awareness, { kind: 'outline', ids: ['plan'] })
    // #endregion
    // #region ring
    await render(
      <template>
        <PresenceRing @awareness={{awareness}} @target='plan'>Plan the release</PresenceRing>
      </template>,
    )
    // #endregion
    // #region harness
    const ring = new PresenceRingHarness(ember())
    await ring.state.should.equal('selected')
    await ring.names.should.deep.equal(['Ben'])
    // #endregion
  })
})
