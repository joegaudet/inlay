import { Harness, role } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/**
 * One lane of a Lattice board (`<LatticeBoard>` of `@ember-lattice/ember`) on Inlay cards. Use
 * `BoardLaneHarness.at(env, role('listbox', { name: 'To do' }))` for the lane `To do`.
 */
@Harness({ host: role('listbox') })
export class BoardLaneHarness extends InlayHarness {
  /** The text of each card of the lane, in order. */
  async cards(): Promise<string[]> {
    return (await this.elementBy(role('option')).texts()).map(card => card.trim())
  }
}
