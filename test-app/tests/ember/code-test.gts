import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { testId } from '@harnessed-ts/core'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { mountCode } from '@inlay-ts/codemirror'
import { pipe, pipeAwareness } from '@inlay-ts/conformance'
import { Code } from '@inlay-ts/ember'
import { CodeHarness } from '@inlay-ts/test-support'

/** Two Yjs documents in one room: each update and each awareness state goes to the other. */
function room() {
  const engine = yjsEngine()
  const [ana, ben] = [engine.create(), engine.create()]
  ana.awareness.setLocalStateField('user', { id: 'ana', name: 'Ana', color: '#1d4ed8' })
  ben.awareness.setLocalStateField('user', { id: 'ben', name: 'Ben', color: '#b91c1c' })
  const stops = [pipe(ana, ben), pipeAwareness(ana.awareness, ben.awareness)]
  return { ana, ben, stop: () => stops.forEach(stop => stop()) }
}

module('Ember | <Inlay::Code>', function (hooks) {
  setupRenderingTest(hooks)

  test('an edit of one person shows in the editor of the other (FR-4)', async function () {
    const { ana, ben, stop } = room()
    ana.text('code').insert(0, 'let x = 1')
    await render(
      <template>
        <Code @label="Ana" @mount={{mountCode ana}} data-test-ana />
        <Code @label="Ben" @mount={{mountCode ben}} data-test-ben />
      </template>,
    )
    const anas = CodeHarness.at(ember(), testId('ana'))
    const bens = CodeHarness.at(ember(), testId('ben'))
    await anas.state.should.equal('ready')
    await bens.code.should.equal('let x = 1')
    // Ben types: his edit goes through the room to the editor of Ana.
    ben.text('code').insert(9, ';')
    await anas.code.should.equal('let x = 1;')
    ana.text('code').delete(0, 4)
    await bens.code.should.equal('x = 1;')
    stop()
  })

  test('shows the remote cursor of the other person', async function () {
    const { ana, ben, stop } = room()
    ana.text('code').insert(0, 'const answer = 42')
    await render(
      <template>
        <Code @label="Ana" @mount={{mountCode ana}} data-test-ana />
        <Code @label="Ben" @mount={{mountCode ben}} data-test-ben />
      </template>,
    )
    await CodeHarness.at(ember(), testId('ana')).click()
    await CodeHarness.at(ember(), testId('ben')).hasCursor('Ana').should.equal(true)
    stop()
  })

  test('says clearly that a Loro document cannot edit code (FR-4)', async function () {
    // A dynamic import: the Loro WebAssembly loads with a top-level await, which must not delay
    // the start of the tests.
    const { loroEngine } = await import('@dovetail-ts/crdt-loro')
    const handle = loroEngine().create()
    await render(<template><Code @label="Loro" @mount={{mountCode handle}} /></template>)
    const code = new CodeHarness(ember())
    await code.state.should.equal('error')
    await code.error.should.match(/"loro" engine does not support "code"/)
    handle.destroy()
  })
})
