// The samples of kinds/poll.md. Each region is a code block of that page, and
// tests/unit/samples-test.ts checks that the page shows the code that runs here.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { MemoryMap, Poll } from '@inlay-ts/core'
import type { RecordMap } from '@inlay-ts/core'
import { Poll as PollView } from '@inlay-ts/ember'
import { PollHarness } from '@inlay-ts/test-support'

/** A document in memory with the maps of a Dovetail `DocHandle`. */
function memoryDoc() {
  const maps = new Map<string, RecordMap>()
  return {
    map(name: string): RecordMap {
      const map = maps.get(name) ?? new MemoryMap()
      maps.set(name, map)
      return map
    },
  }
}

module('Guide | poll', function (hooks) {
  setupRenderingTest(hooks)

  test('a poll with one vote for each user', async function () {
    const handle = memoryDoc()
    // #region setup
    const poll = new Poll(handle)
    poll.setup('Which day for lunch?', [
      { id: 'tue', label: 'Tuesday' },
      { id: 'thu', label: 'Thursday' },
    ])
    // #endregion
    // #region vote
    poll.vote('ana', 'tue')
    poll.vote('ana', 'thu')
    poll.tally() // { tue: 0, thu: 1 }
    // #endregion
    // #region render
    await render(<template><PollView @poll={{poll}} @user='ana' /></template>)
    // #endregion
    // #region harness
    const view = new PollHarness(ember())
    await view.choose('Tuesday')
    await view.tally.should.deep.equal(['Tuesday: 1 vote', 'Thursday: 0 votes'])
    // #endregion
  })
})
