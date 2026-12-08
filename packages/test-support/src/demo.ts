import { Harness, label, role, testId } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/**
 * The room of a demo page of the guide: "Start a room", the link of the room, the engine, and a
 * note that tells where the two panes sync. `mode()` is `page`, `connecting`, `relay`,
 * `fallback` (no relay) or `unsynced` (the relay did not send the document).
 */
@Harness({ host: role('region', { name: 'Demo room' }) })
export class DemoHarness extends InlayHarness {
  /** Where the panes sync now. */
  async mode(): Promise<string | null> {
    return this.self.attribute('data-mode')
  }

  /** The text of the note. */
  async note(): Promise<string> {
    return (await this.elementBy(testId('demo-note')).text()).trim()
  }

  /** The link of the room. Empty when the page has no room. */
  async link(): Promise<string> {
    return this.elementBy(label('Room link')).inputValue()
  }

  /** Starts a room with a new random id. */
  async start(): Promise<void> {
    await this.elementBy(role('button', { name: 'Start a room' })).click()
  }
}
