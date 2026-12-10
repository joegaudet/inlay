import { ComponentHarness, Harness, testId } from '@harnessed-ts/core'
import type { EnvConfig, Selector } from '@harnessed-ts/core'
import { paintOf } from './paint'
import type { Paint } from './paint'

/**
 * The base of the Inlay harnesses. Each component harness extends it and sets its own host
 * with `@Harness({ host })`. The base reads the two things that each Inlay component shows:
 * its state (the `data-state` attribute of the host) and its text.
 *
 * The base itself finds `data-test-inlay` (or the test id attribute of the driver).
 * `InlayHarness.at(env, selector)` reads any element.
 */
@Harness({ host: testId('inlay') })
export class InlayHarness extends ComponentHarness {
  /** A harness of this class on the element of `host`, in place of the host of the class. */
  static at<T extends InlayHarness>(
    this: new (env: EnvConfig, parentScope?: readonly Selector[]) => T,
    env: EnvConfig,
    host: Selector,
    parentScope: readonly Selector[] = [],
  ): T {
    const harness = new this(env, parentScope)
    harness._scope = [...parentScope, host]
    return harness
  }

  /** The `data-state` attribute of the host, or null. */
  async state(): Promise<string | null> {
    return this.self.attribute('data-state')
  }

  /** The text of the host, without the white space at the ends. */
  async text(): Promise<string> {
    return (await this.self.text()).trim()
  }

  /**
   * The tone (`light` or `dark`) of the background behind the host and of its text, from the
   * colours that the browser computes. Only the drivers that run in the page can read it.
   */
  async paint(): Promise<Paint> {
    return paintOf(this.self)
  }
}
