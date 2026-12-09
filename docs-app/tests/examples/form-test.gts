// The samples of kinds/form.md. Each region is a code block of that page, and
// tests/unit/samples-test.ts checks that the page shows the code that runs here.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { get, set } from '@ember/object'
import { role } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { Form } from '@ember-formwright/ember'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, sync } from '@inlay-ts/conformance'
import { createDoc, openDoc } from '@inlay-ts/core'
import { formAnswers } from '@inlay-ts/formwright'
import { FormHarness } from '@inlay-ts/test-support'

module('Guide | form', function (hooks) {
  setupRenderingTest(hooks)

  test('two forms on one form document', async function () {
    const engine = yjsEngine()
    const peer = engine.create()
    // #region create
    const handle = engine.create()
    createDoc(handle, 'form')
    const form = formAnswers(openDoc(handle, 'form'), { read: get, write: set })
    // #endregion
    sync(handle, peer)
    pipe(handle, peer)
    const peerForm = formAnswers(openDoc(peer, 'form'), { read: get, write: set })
    // #region render
    await render(
      <template>
        <Form @model={{form.answers}} @adapter={{form.adapter}} aria-label='Mine' as |f|>
          <f.Field @for='title' @label='Title' />
        </Form>
        <Form @model={{peerForm.answers}} @adapter={{peerForm.adapter}} aria-label='Peer' as |f|>
          <f.Field @for='title' @label='Title' />
        </Form>
      </template>,
    )
    // #endregion
    // #region harness
    await FormHarness.at(ember(), role('form', { name: 'Mine' })).fill('Title', 'Team lunch')
    const other = FormHarness.at(ember(), role('form', { name: 'Peer' }))
    await other.value('Title').should.equal('Team lunch')
    // #endregion
    form.stop()
    peerForm.stop()
    handle.destroy()
    peer.destroy()
  })
})
