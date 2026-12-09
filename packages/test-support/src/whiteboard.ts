import { Harness, role, testId } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/**
 * A Spline whiteboard (`<Flow>` of `@spline-ts/ember`) on Inlay records. Give the flow an
 * `@ariaLabel`, and use `WhiteboardHarness.at(env, role('application', { name }))` when a page has
 * two flows.
 */
@Harness({ host: role('application') })
export class WhiteboardHarness extends InlayHarness {
  /** The text of each node that the flow shows. */
  async nodes(): Promise<string[]> {
    return (await this.elementBy(testId('spline-node')).texts()).map(node => node.trim()).sort()
  }
}
