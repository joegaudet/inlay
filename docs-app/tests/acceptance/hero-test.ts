import { module, test } from 'qunit'
import { setupApplicationTest, useScheme } from 'docs-app/tests/helpers'
import { visit } from '@ember/test-helpers'
import Service from '@ember/service'
import { role, testId, text } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { BoardLaneHarness, DemoHarness, InlayHarness } from '@inlay-ts/test-support'
import { a11yAudit } from 'ember-a11y-testing/test-support'

/** The room loads its engine after the route. */
const TIMEOUT = 15000

/** The location of the frame on the landing page: `guide/#hero`. */
class HeroLocation extends Service {
  search = ''
  hash = '#hero'
  href = `https://ember-workbench.dev/inlay/guide/${this.hash}`
  setHash(hash: string) {
    this.hash = hash
  }
  onHashChange() {
    return () => {}
  }
}

/**
 * The live demo of the landing page (docs/site/index.html) is a frame of `guide/#hero`: the
 * board demo, with no guide chrome, and two panes that sync in the page.
 */
module('Acceptance | hero', function (hooks) {
  setupApplicationTest(hooks)

  hooks.beforeEach(function () {
    this.owner.register('service:demo-location', HeroLocation)
  })

  test('guide/#hero shows the board of Ana and Ben, in sync in the page, with no guide chrome', async function () {
    await visit('/')
    const panes = InlayHarness.at(ember(), testId('demo-panes'))
    await panes.self.waitFor('visible', { timeout: TIMEOUT })
    await DemoHarness.at(ember(), role('region', { name: 'Demo room' })).mode.should.equal('page')
    const benDoing = BoardLaneHarness.at(ember(), role('listbox', { name: 'Doing' }), [
      role('group', { name: 'Pane of Ben' }),
    ])
    await benDoing.waitForCard('Build the relay')
    await benDoing.cards.should.deep.equal(['Build the relay'])
    await InlayHarness.at(ember(), role('navigation', { name: 'Guide' })).should.be.absent()
    await InlayHarness.at(ember(), role('button', { name: 'Start a room' })).should.be.absent()
    await a11yAudit()
  })

  test('the guide without the hash still starts at the introduction', async function () {
    this.owner.lookup('service:demo-location').setHash('')
    await visit('/')
    const title = InlayHarness.at(ember(), role('heading', { level: 1 }))
    await title.self.waitFor('visible', { timeout: TIMEOUT })
    await title.text.should.equal('Introduction')
  })
})

/**
 * The landing page puts `data-scheme` on the root of the frame (docs/site/site.js). The frame, its
 * panes and the board then show the scheme of the landing page.
 */
for (const scheme of ['light', 'dark'] as const) {
  module(`Acceptance | hero | the ${scheme} scheme`, function (hooks) {
    setupApplicationTest(hooks)
    useScheme(hooks, scheme)

    hooks.beforeEach(function () {
      this.owner.register('service:demo-location', HeroLocation)
    })

    test(`guide/#hero shows the board in the ${scheme} scheme`, async function () {
      const paint =
        scheme === 'dark'
          ? { background: 'dark', text: 'light' }
          : { background: 'light', text: 'dark' }
      await visit('/')
      const panes = InlayHarness.at(ember(), testId('demo-panes'))
      await panes.self.waitFor('visible', { timeout: TIMEOUT })
      const ben = [role('group', { name: 'Pane of Ben' })]
      await BoardLaneHarness.at(ember(), role('listbox', { name: 'Doing' }), ben).waitForCard(
        'Build the relay',
      )
      await InlayHarness.at(
        ember(),
        role('group', { name: 'Pane of Ben' }),
      ).paint.should.deep.equal(paint)
      await InlayHarness.at(
        ember(),
        role('listbox', { name: 'Doing' }),
        ben,
      ).paint.should.deep.equal(paint)
      await InlayHarness.at(ember(), text('Build the relay'), ben).paint.should.deep.equal(paint)
      await a11yAudit()
    })
  })
}
