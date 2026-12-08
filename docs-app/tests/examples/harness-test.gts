// The samples of getting-started/testing.md. Each region is a code block of that page, and
// tests/unit/samples-test.ts checks that the page shows the code that runs here.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { InlayHarness } from '@inlay-ts/test-support'

module('Guide | testing', function (hooks) {
  setupRenderingTest(hooks)

  test('a harness reads the state and the text of its host', async function () {
    await render(
      <template>
        <section data-test-poll data-state='open'>Lunch: 3 votes</section>
      </template>,
    )
    // #region read
    const poll = InlayHarness.at(ember(), testId('poll'))
    await poll.state.should.equal('open')
    await poll.text.should.equal('Lunch: 3 votes')
    // #endregion
  })
})
