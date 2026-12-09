import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render, settled } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { PresenceRing } from '@inlay-ts/ember'
import { MemoryAwareness, setSelection } from '@inlay-ts/core'
import { PresenceRingHarness } from '@inlay-ts/test-support'

const ana = { id: 'ana', name: 'Ana', color: '#1d4ed8' }
const ben = { id: 'ben', name: 'Ben', color: '#b91c1c' }
const chi = { id: 'chi', name: 'Chi', color: '#0f766e' }

module('Ember | <Inlay::PresenceRing>', function (hooks) {
  setupRenderingTest(hooks)

  test('shows the name of each person who selects the target (FR-14)', async function () {
    const awareness = new MemoryAwareness(ana)
    await render(
      <template>
        <PresenceRing @awareness={{awareness}} @target="item-1">Plan the release</PresenceRing>
      </template>,
    )
    const ring = new PresenceRingHarness(ember())
    await ring.state.should.equal('idle')
    await ring.names.should.deep.equal([])
    awareness.peer('c2', { user: ben, selection: { kind: 'outline', ids: ['item-1'] } })
    awareness.peer('c3', { user: chi, selection: { kind: 'outline', ids: ['item-2'] } })
    await settled()
    await ring.state.should.equal('selected')
    await ring.names.should.deep.equal(['Ben'])
    await ring.text.should.contain('Plan the release')
  })

  test('shows a field selection, and not the selection of the local user', async function () {
    const awareness = new MemoryAwareness(ana)
    setSelection(awareness, { field: 'title' })
    awareness.peer('c2', { user: ben, selection: { field: 'title' } })
    await render(
      <template>
        <PresenceRing @awareness={{awareness}} @target="title">Title</PresenceRing>
      </template>,
    )
    await new PresenceRingHarness(ember()).names.should.deep.equal(['Ben'])
  })

  test('removes the name when the awareness of the person goes (FR-14)', async function () {
    const awareness = new MemoryAwareness(ana)
    awareness.peer('c2', { user: ben, selection: { kind: 'outline', ids: ['item-1'] } })
    await render(
      <template>
        <PresenceRing @awareness={{awareness}} @target="item-1">Plan</PresenceRing>
      </template>,
    )
    const ring = new PresenceRingHarness(ember())
    await ring.names.should.deep.equal(['Ben'])
    awareness.leave('c2')
    await settled()
    await ring.state.should.equal('idle')
    await ring.names.should.deep.equal([])
  })

  test('shows one name for a person with two tabs', async function () {
    const awareness = new MemoryAwareness(ana)
    awareness.peer('c2', { user: ben, selection: { field: 'title' } })
    awareness.peer('c3', { user: ben, selection: { field: 'title' } })
    await render(
      <template>
        <PresenceRing @awareness={{awareness}} @target="title">Title</PresenceRing>
      </template>,
    )
    await new PresenceRingHarness(ember()).names.should.deep.equal(['Ben'])
  })

  test('with @kind, shows only the selections of that kind (review 12)', async function () {
    const awareness = new MemoryAwareness(ana)
    awareness.peer('c2', { user: ben, selection: { kind: 'board', ids: ['item-1'] } })
    awareness.peer('c3', { user: chi, selection: { kind: 'outline', ids: ['item-1'] } })
    await render(
      <template>
        <PresenceRing @awareness={{awareness}} @target="item-1" @kind="outline">Plan</PresenceRing>
      </template>,
    )
    await new PresenceRingHarness(ember()).names.should.deep.equal(['Chi'])
  })
})
