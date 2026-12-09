import { Harness, role, testId, text } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/**
 * A Lattice sheet (`LatticeSheet` of `@ember-lattice/sheet/surface`) on an Inlay sheet document.
 * Its root is a `group` with the name of the sheet: use
 * `SheetHarness.at(env, role('group', { name }))` when a page has two sheets.
 */
@Harness({ host: role('group') })
export class SheetHarness extends InlayHarness {
  /** The text of each cell in view, row by row. */
  async cells(): Promise<string[]> {
    return (await this.elementBy(role('gridcell')).texts()).map(text => text.trim())
  }

  /**
   * Waits until a cell with `value` shows. The first wait is long: the worker loads IronCalc
   * before the sheet shows.
   */
  async waitForCell(value: string, timeout = 20000): Promise<void> {
    await this.elementBy(text(value)).waitFor('visible', { timeout })
  }

  /** Waits until the pane shows its error: the document did not load. */
  async waitForError(timeout = 20000): Promise<void> {
    await this.elementBy(testId('inlay-sheet-error')).waitFor('visible', { timeout })
  }

  /** The error of the pane, on one line, or null when there is no error. */
  async error(): Promise<string | null> {
    const error = this.elementBy(testId('inlay-sheet-error'))
    return (await error.count()) === 0 ? null : (await error.text()).replace(/\s+/g, ' ').trim()
  }

  /** Each other user on the sheet: the name, then the place of the cursor. */
  async people(): Promise<string[]> {
    return (await this.elementBy(role('listitem')).texts()).map(text =>
      text.replace(/\s+/g, ' ').trim(),
    )
  }
}
