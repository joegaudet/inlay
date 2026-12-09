import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render, settled, waitUntil } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { MapFollow } from '@inlay-ts/ember'
import type { MapFollowApi } from '@inlay-ts/ember'
import { MemoryAwareness, views } from '@inlay-ts/core'
import { MapHarness } from '@inlay-ts/test-support'
import { testId } from '@harnessed-ts/core'

const ben = { id: 'ben', name: 'Ben', color: '#b91c1c' }
const paris = { lng: 2.35, lat: 48.85, zoom: 11, bearing: 0, pitch: 0 }
const rome = { lng: 12.5, lat: 41.9, zoom: 10, bearing: 0, pitch: 0 }
const oslo = { lng: 10.75, lat: 59.91, zoom: 9, bearing: 0, pitch: 0 }

/** Keeps the value that the component yields, so the test can call `onMove` as the map does. */
class Yielded {
  api: MapFollowApi | undefined
  keep = (api: MapFollowApi) => {
    this.api = api
  }
  /** A move event of MapLibre. A move of the user has an original event. */
  move(viewState: typeof paris, user: boolean) {
    this.api!.onMove({ viewState, originalEvent: user ? new Event('mousemove') : undefined })
    return settled()
  }
}

/** Sends each change of the local state of `from` to `to`, as a room does. */
function mirror(from: MemoryAwareness, to: MemoryAwareness, id: string) {
  let sent = ''
  from.onChange(() => {
    const state = from.getStates().get(from.clientId)!
    if (JSON.stringify(state) === sent) return
    sent = JSON.stringify(state)
    to.peer(id, state)
  })
}

module('Ember | <Inlay::MapFollow>', function (hooks) {
  setupRenderingTest(hooks)

  test('writes its camera to the view, and writes a move of the user (FR-11)', async function () {
    const ana = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    // Chi sees the state of Ana, so Chi can follow Ana.
    const chi = new MemoryAwareness({ id: 'chi', name: 'Chi', color: '#0f766e' })
    ana.onChange(() => chi.peer('ana', ana.getStates().get(ana.clientId)!))
    const yielded = new Yielded()
    await render(
      <template>
        <MapFollow @awareness={{ana}} @camera={{paris}} data-test-ana as |map|>
          {{yielded.keep map}}
        </MapFollow>
        <MapFollow @awareness={{chi}} @camera={{oslo}} data-test-chi />
      </template>,
    )
    const anaMap = MapHarness.at(ember(), testId('ana'))
    const chiMap = MapHarness.at(ember(), testId('chi'))
    await anaMap.camera.should.deep.equal(paris)
    await chiMap.people.should.deep.equal(['Ana'])
    await chiMap.follow('Ana')
    await chiMap.camera.should.deep.equal(paris)
    await yielded.move(rome, true)
    await anaMap.camera.should.deep.equal(rome)
    // The write of the camera can wait for the end of its interval of 100 ms.
    await waitUntil(() => JSON.stringify(views(chi)[0]?.value) === JSON.stringify(rome))
    await chiMap.camera.should.deep.equal(rome)
  })

  test('follows the camera of a person until the user pans (FR-11)', async function () {
    const ana = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    ana.peer('c2', { user: ben, view: rome })
    const yielded = new Yielded()
    await render(
      <template>
        <MapFollow @awareness={{ana}} @camera={{paris}} as |map|>{{yielded.keep map}}</MapFollow>
      </template>,
    )
    const view = new MapHarness(ember())
    await view.state.should.equal('idle')
    await view.people.should.deep.equal(['Ben'])
    await view.follow('Ben')
    await view.state.should.equal('following')
    await view.status.should.equal('Following Ben')
    await view.camera.should.deep.equal(rome)
    ana.peer('c2', { user: ben, view: oslo })
    await settled()
    await view.camera.should.deep.equal(oslo)
    // The map moves to the new camera: a move of the code does not stop follow.
    await yielded.move(oslo, false)
    await view.state.should.equal('following')
    await yielded.move(paris, true)
    await view.state.should.equal('idle')
    await view.camera.should.deep.equal(paris)
    ana.peer('c2', { user: ben, view: rome })
    await settled()
    await view.camera.should.deep.equal(paris)
  })

  test('stops follow when the person leaves, or when the user stops it', async function () {
    const ana = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    ana.peer('c2', { user: ben, view: rome })
    await render(<template><MapFollow @awareness={{ana}} @camera={{paris}} /></template>)
    const view = new MapHarness(ember())
    await view.follow('Ben')
    ana.leave('c2')
    await settled()
    await view.state.should.equal('idle')
    await view.camera.should.deep.equal(rome)
    ana.peer('c2', { user: ben, view: oslo })
    await settled()
    await view.follow('Ben')
    await view.camera.should.deep.equal(oslo)
    await view.unfollow()
    await view.state.should.equal('idle')
  })

  test('two maps that see each other render in one page', async function () {
    const ana = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    const chi = new MemoryAwareness({ id: 'chi', name: 'Chi', color: '#0f766e' })
    mirror(ana, chi, 'ana')
    mirror(chi, ana, 'chi')
    await render(
      <template>
        <MapFollow @awareness={{ana}} @camera={{paris}} data-test-ana />
        <MapFollow @awareness={{chi}} @camera={{oslo}} data-test-chi />
      </template>,
    )
    await MapHarness.at(ember(), testId('ana')).people.should.deep.equal(['Chi'])
    await MapHarness.at(ember(), testId('chi')).people.should.deep.equal(['Ana'])
  })

  test('ignores a view that is not a camera (the awareness is not trusted)', async function () {
    const ana = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    ana.peer('c2', { user: ben, view: { slide: 'intro' } })
    ana.peer('c3', {
      user: { id: 'chi', name: 'Chi', color: '#0f766e' },
      view: { ...rome, lat: 99 },
    })
    await render(<template><MapFollow @awareness={{ana}} @camera={{paris}} /></template>)
    await new MapHarness(ember()).people.should.deep.equal([])
  })
})
