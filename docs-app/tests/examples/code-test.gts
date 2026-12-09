// The samples of kinds/code.md. Each region is a code block of that page, and
// tests/unit/samples-test.ts checks that the page shows the code that runs here.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { testId } from '@harnessed-ts/core'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { codeSync, mountCode } from '@inlay-ts/codemirror'
import { pipe, pipeAwareness, sync } from '@inlay-ts/conformance'
import { createDoc } from '@inlay-ts/core'
import { Code } from '@inlay-ts/ember'
import { CodeHarness } from '@inlay-ts/test-support'

module('Guide | code', function (hooks) {
  setupRenderingTest(hooks)

  test('two editors on one code document', async function () {
    const engine = yjsEngine()
    const peer = engine.create()
    // #region create
    const handle = engine.create()
    createDoc(handle, 'code')
    handle.text('code').insert(0, 'let total = 0')
    // #endregion
    sync(handle, peer)
    pipe(handle, peer)
    pipeAwareness(handle.awareness, peer.awareness)
    // #region extension
    const extension = codeSync(handle) // the text `code`, with the remote cursors
    // #endregion
    // #region render
    await render(
      <template>
        <Code @label='main.js' @mount={{mountCode handle}} data-test-mine />
        <Code @label='main.js' @mount={{mountCode peer}} data-test-peer />
      </template>,
    )
    // #endregion
    // #region harness
    const peerEditor = CodeHarness.at(ember(), testId('peer'))
    handle.text('code').insert(13, ' + 1')
    await peerEditor.code.should.equal('let total = 0 + 1')
    // #endregion
    // `mountCode` uses the same extension; the sample shows it for an editor of the app.
    void extension
    await CodeHarness.at(ember(), testId('mine')).state.should.equal('ready')
    handle.destroy()
    peer.destroy()
  })

  test('a Loro document cannot edit code', async function () {
    // A dynamic import: the Loro WebAssembly loads with a top-level await.
    const { loroEngine } = await import('@dovetail-ts/crdt-loro')
    const handle = loroEngine().create()
    // #region loro
    await render(<template><Code @label='main.js' @mount={{mountCode handle}} /></template>)
    await new CodeHarness(ember()).error.should.match(/does not support "code"/)
    // #endregion
    handle.destroy()
  })
})
