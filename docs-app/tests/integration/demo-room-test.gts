import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import Service from '@ember/service'
import { role, testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import type { DocHandle } from '@dovetail-ts/crdt'
import { createDoc } from '@inlay-ts/core'
import { DemoHarness, InlayHarness } from '@inlay-ts/test-support'
import DemoRoom from '../../app/components/demo/room.gts'
import type { PaneLink } from '../../app/demos/room.ts'

/** The location of the page: a room on a relay. */
class TestLocation extends Service {
  search = '?relay=ws://relay.test'
  hash = '#room=stalled-room&engine=yjs'
  href = `https://ember-workbench.dev/inlay/demos/x${this.hash}`
  setHash(hash: string) {
    this.hash = hash
  }
  onHashChange() {
    return () => {}
  }
}

const seed = (handle: DocHandle) => createDoc(handle, 'poll')

/** A relay that accepts the connection of both panes, and never sends a document. */
const connectsButNeverSyncs = (): Promise<PaneLink> => Promise.resolve({ stop: () => {} })

module('Integration | DemoRoom', function (hooks) {
  setupRenderingTest(hooks)

  hooks.beforeEach(function () {
    this.owner.register('service:demo-location', TestLocation)
  })

  test('a relay that connects but does not sync: the panes sync in the page, and the note says why', async function () {
    await render(
      <template>
        <DemoRoom
          @kind='poll'
          @seed={{seed}}
          @connect={{connectsButNeverSyncs}}
          @syncTimeout={{50}}
        />
      </template>,
    )
    const demo = DemoHarness.at(ember(), role('region', { name: 'Demo room' }))
    // The room opens its documents after the render, so wait for the panes.
    await InlayHarness.at(ember(), testId('demo-panes')).self.waitFor('visible')
    await demo.mode.should.equal('unsynced')
    await demo.note.should.equal(
      'The demo relay did not send the room in time. The two panes sync in this page only.',
    )
  })
})
