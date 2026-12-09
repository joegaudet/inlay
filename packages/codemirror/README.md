# @inlay-ts/codemirror

Co-edited code in CodeMirror 6, on Inlay (FR-4 of the PRD). The text is the plain text of the
engine (`DocHandle.text` of Dovetail 2.0), and the remote cursors come through the awareness of
the document. Only the Yjs engine has the `code` capability.

```ts
import { codeSync, mountCode } from '@inlay-ts/codemirror'

const extension = codeSync(handle) // a CodeMirror extension
```

```hbs
<Code @label='main.js' @mount={{mountCode handle}} />
```

- `codeSync(handle, { name })` binds an editor to the text `name` (default `code`) with
  `y-codemirror.next`. It throws the `CapabilityError` of Dovetail on Loro and Automerge.
- `mountCode(handle, { name, extensions })` gives the function that `<Code>` of `@inlay-ts/ember`
  calls with its element. It makes an `EditorView`, and gives the function that stops it.

Peer dependencies: `@codemirror/state`, `@codemirror/view`, `@dovetail-ts/crdt` and
`@dovetail-ts/crdt-yjs` 2.0 or later, and `yjs`.

MIT licence.
