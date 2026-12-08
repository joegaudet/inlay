// @inlay-ts/codemirror: co-edited code in CodeMirror 6 (FR-4). The text is the plain text of the
// engine (`DocHandle.text`, the `code` capability of Dovetail 2.0), and the remote cursors come
// through the awareness of the document. Only the Yjs engine has `code`.
import { EditorState } from '@codemirror/state'
import type { Extension } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { requireCapability } from '@dovetail-ts/crdt'
import type { DocHandle } from '@dovetail-ts/crdt'
import { YjsDocHandle } from '@dovetail-ts/crdt-yjs'
import { yCollab } from 'y-codemirror.next'

/** The name of the text of a code document. */
export const CODE_TEXT = 'code'

export interface CodeOptions {
  /** The name of the text in the document. Default `code`. */
  name?: string
}

export interface MountCodeOptions extends CodeOptions {
  /** More CodeMirror extensions: a language, a theme or a keymap. */
  extensions?: Extension[]
}

/**
 * The CodeMirror extension that binds the editor to the text `name` of `handle`, with the remote
 * cursors of its awareness. Throws the `CapabilityError` of Dovetail when the engine does not
 * have `code` (Loro and Automerge).
 */
export function codeSync(handle: DocHandle, options: CodeOptions = {}): Extension {
  requireCapability(handle.engine, 'code')
  // Only the Yjs engine has `code`, and the binding needs its `Y.Text` and its awareness.
  if (!(handle instanceof YjsDocHandle)) {
    throw new TypeError(`The code kind needs a Yjs document, not a "${handle.engine.name}" one.`)
  }
  const text = handle.doc.getText(options.name ?? CODE_TEXT)
  return yCollab(text, handle.yAwareness)
}

/**
 * A function that makes a CodeMirror editor on the text of `handle` in an element, with the
 * accessible name `label`, and gives the function that stops it. Give it to `@mount` of `<Code>` of `@inlay-ts/ember`. The function throws
 * the `CapabilityError` of Dovetail when the engine does not have `code`, so the component can
 * show the message.
 */
export function mountCode(
  handle: DocHandle,
  options: MountCodeOptions = {},
): (element: HTMLElement, label?: string) => () => void {
  return (element, label) => {
    const extension = codeSync(handle, options)
    const text = handle.text(options.name ?? CODE_TEXT)
    const view = new EditorView({
      parent: element,
      state: EditorState.create({
        doc: text.toString(),
        extensions: [
          extension,
          // The accessible name of the text box.
          ...(label ? [EditorView.contentAttributes.of({ 'aria-label': label })] : []),
          ...(options.extensions ?? []),
        ],
      }),
    })
    return () => view.destroy()
  }
}
