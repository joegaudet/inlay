// Two editors on one code document: Ana and Ben each have a Yjs document, and the two documents
// send each update and each awareness state to the other, as a room does.
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { mountCode } from '@inlay-ts/codemirror'
import { pipe, pipeAwareness } from '@inlay-ts/conformance'
import { Code } from '@inlay-ts/ember'
import Surface from '../ember/surface.gts'

const engine = yjsEngine()
const ana = engine.create()
const ben = engine.create()
ana.awareness.setLocalStateField('user', { id: 'ana', name: 'Ana', color: '#1d4ed8' })
ben.awareness.setLocalStateField('user', { id: 'ben', name: 'Ben', color: '#b91c1c' })
pipe(ana, ben)
pipeAwareness(ana.awareness, ben.awareness)
ana.text('code').insert(0, 'function add(a, b) {\n  return a + b\n}\n')

export const story = { name: 'Inlay/Code/Two editors' }

export const template = <template>
  <Surface @title="Type in one editor: the text and the cursor show in the other.">
    <Code @label="Ana: main.js" @mount={{mountCode ana}} />
    <Code @label="Ben: main.js" @mount={{mountCode ben}} />
  </Surface>
</template>
