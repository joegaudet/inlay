import { Harness, testId } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/**
 * `<Inlay::PresenceRing>`: a ring with the names of the people who select its target.
 * `state()` is `selected` or `idle`.
 */
@Harness({ host: testId('inlay-presence-ring') })
export class PresenceRingHarness extends InlayHarness {
  /** The names of the people who select the target, in the order of the awareness. */
  async names(): Promise<string[]> {
    return this.elementBy(testId('inlay-presence-name')).texts()
  }
}
