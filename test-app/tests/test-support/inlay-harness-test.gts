// InlayHarness, the base of the Inlay harnesses, in a real browser. The Vitest tests of
// @inlay-ts/test-support run it on jsdom. This test runs the built package in Chrome.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { InlayHarness } from '@inlay-ts/test-support'

module('Test support | InlayHarness', function (hooks) {
  setupRenderingTest(hooks)

  test('reads the state and the text of a host', async function () {
    await render(
      <template>
        <section data-test-poll data-state="open">Lunch: 3 votes</section>
      </template>,
    )
    const poll = InlayHarness.at(ember(), testId('poll'))
    await poll.state.should.equal('open')
    await poll.text.should.equal('Lunch: 3 votes')
  })
})
