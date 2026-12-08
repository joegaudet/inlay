import { Harness, role, testId, text } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/** `<Inlay::Code>`: a co-edited code editor. `state()` is `ready` or `error`. */
@Harness({ host: testId('inlay-code') })
export class CodeHarness extends InlayHarness {
  /**
   * The text of the editor, without the names on the remote cursors. The lines follow each other
   * with no line break.
   */
  async code(): Promise<string> {
    // y-codemirror.next puts each name between word joiners (U+2060).
    return (await this.#editor().text()).replace(/\u2060+[^\u2060]*\u2060/g, '')
  }

  /** Clicks in the editor: it gets the focus and a cursor, which goes to the other people. */
  async click(): Promise<void> {
    await this.#editor().click()
  }

  /** True when the editor shows the remote cursor of the person `name`. */
  async hasCursor(name: string): Promise<boolean> {
    return (
      (await this.elementBy(testId('inlay-code-editor')).count()) > 0 &&
      (await this.elementBy(text(name)).count()) > 0
    )
  }

  /** The message of the error, on one line, or null when there is no error. */
  async error(): Promise<string | null> {
    const error = this.elementBy(testId('inlay-code-error'))
    return (await error.count()) === 0 ? null : (await error.text()).replace(/\s+/g, ' ').trim()
  }

  #editor() {
    return this.elementBy(role('textbox'))
  }
}
