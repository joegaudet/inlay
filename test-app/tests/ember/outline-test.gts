import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render, settled } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { Outline } from '@inlay-ts/ember'
import { MemoryAwareness, MemoryMap, records } from '@inlay-ts/core'
import { OutlineHarness, PresenceRingHarness } from '@inlay-ts/test-support'

/** An outline with the items `ids` under the root. The title of each item is its id. */
function outline(...ids: string[]) {
  const items = records(new MemoryMap())
  for (const id of ids) items.put({ id, title: id })
  return items
}

module('Ember | <Inlay::Outline>', function (hooks) {
  setupRenderingTest(hooks)

  test('shows the tree with the tree and treeitem roles (FR-3)', async function () {
    const items = outline('Plan', 'Build')
    items.put({ id: 'Spec', title: 'Spec' }, { parent: 'Plan' })
    await render(<template><Outline @records={{items}} @label="Release" /></template>)
    const tree = new OutlineHarness(ember())
    await tree.state.should.equal('ready')
    await tree.lines.should.deep.equal(['Plan', '  Spec', 'Build'])
  })

  test('Tab makes the item a child of the item above it (NFR-3)', async function () {
    const items = outline('Plan', 'Spec', 'Build')
    await render(<template><Outline @records={{items}} @label="Release" /></template>)
    const tree = new OutlineHarness(ember())
    await tree.press('Spec', 'Tab')
    await tree.lines.should.deep.equal(['Plan', '  Spec', 'Build'])
    await tree.selected.should.equal('Spec')
    await tree.press('Build', 'Tab')
    await tree.lines.should.deep.equal(['Plan', '  Spec', '  Build'])
    await tree.press('Build', 'Tab')
    await tree.lines.should.deep.equal(['Plan', '  Spec', '    Build'])
  })

  test('Shift+Tab moves the item after its parent', async function () {
    const items = outline('Plan', 'Build')
    items.put({ id: 'Spec', title: 'Spec' }, { parent: 'Plan' })
    items.put({ id: 'Mock', title: 'Mock' }, { parent: 'Plan' })
    await render(<template><Outline @records={{items}} @label="Release" /></template>)
    const tree = new OutlineHarness(ember())
    await tree.press('Spec', 'Shift+Tab')
    await tree.lines.should.deep.equal(['Plan', '  Mock', 'Spec', 'Build'])
  })

  test('Alt+ArrowUp and Alt+ArrowDown move the item among its siblings', async function () {
    const items = outline('A', 'B', 'C')
    await render(<template><Outline @records={{items}} @label="Letters" /></template>)
    const tree = new OutlineHarness(ember())
    await tree.press('C', 'Alt+ArrowUp')
    await tree.titles.should.deep.equal(['A', 'C', 'B'])
    await tree.press('A', 'Alt+ArrowDown')
    await tree.titles.should.deep.equal(['C', 'A', 'B'])
    await tree.selected.should.equal('A')
  })

  test('the arrows move the focus, and open and close an item', async function () {
    const items = outline('Plan', 'Build')
    items.put({ id: 'Spec', title: 'Spec' }, { parent: 'Plan' })
    items.put({ id: 'Mock', title: 'Mock' }, { parent: 'Plan' })
    await render(<template><Outline @records={{items}} @label="Release" /></template>)
    const tree = new OutlineHarness(ember())
    await tree.press('Plan', 'ArrowDown')
    await tree.selected.should.equal('Spec')
    await tree.press('Spec', 'ArrowLeft')
    await tree.selected.should.equal('Plan')
    await tree.press('Plan', 'ArrowLeft')
    await tree.lines.should.deep.equal(['Plan', 'Build'])
    await tree.childCount('Plan').should.equal('2')
    await tree.press('Plan', 'ArrowRight')
    await tree.lines.should.deep.equal(['Plan', '  Spec', '  Mock', 'Build'])
    await tree.childCount('Plan').should.be.null()
  })

  test('a remote change shows, and a record of a deleted parent shows under the root', async function () {
    const items = outline('P', 'C')
    await render(<template><Outline @records={{items}} @label="Letters" /></template>)
    const tree = new OutlineHarness(ember())
    // A peer moved C under P, and another peer deleted P: C shows under the root (FR-3).
    items.move('C', { parent: 'P' }, 'remote')
    await settled()
    await tree.lines.should.deep.equal(['P', '  C'])
    items.remove('P', 'remote')
    await settled()
    await tree.lines.should.deep.equal(['C'])
  })

  test('writes the selection of the focused item, and shows the selection of others (FR-14)', async function () {
    const items = outline('Plan', 'Build')
    const awareness = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    awareness.peer('ben', {
      user: { id: 'ben', name: 'Ben', color: '#b91c1c' },
      selection: { kind: 'outline', ids: ['Build'] },
    })
    await render(
      <template><Outline @records={{items}} @label="Release" @awareness={{awareness}} /></template>,
    )
    const tree = new OutlineHarness(ember())
    await tree.focus('Plan')
    await new PresenceRingHarness(ember()).nth(1).names.should.deep.equal(['Ben'])
    await tree.selected.should.equal('Plan')
    await new PresenceRingHarness(ember()).nth(0).names.should.deep.equal([])
  })
})
