// The samples of kinds/outline.md. Each region is a code block of that page, and
// tests/unit/samples-test.ts checks that the page shows the code that runs here.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { MemoryMap, records } from '@inlay-ts/core'
import { Outline } from '@inlay-ts/ember'
import { OutlineHarness } from '@inlay-ts/test-support'

module('Guide | outline', function (hooks) {
  setupRenderingTest(hooks)

  test('an outline of records, with the keyboard', async function () {
    // #region records
    const items = records(new MemoryMap())
    items.put({ id: 'plan', title: 'Plan the release' })
    items.put({ id: 'prd', title: 'Write the PRD' })
    // #endregion
    // #region render
    await render(<template><Outline @records={{items}} @label='Release plan' /></template>)
    // #endregion
    // #region harness
    const outline = new OutlineHarness(ember())
    await outline.press('Write the PRD', 'Tab')
    await outline.lines.should.deep.equal(['Plan the release', '  Write the PRD'])
    // #endregion
  })
})
