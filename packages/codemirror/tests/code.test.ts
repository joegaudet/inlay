// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { EditorView } from '@codemirror/view'
import { CapabilityError } from '@dovetail-ts/crdt'
import type { DocHandle } from '@dovetail-ts/crdt'
import { automergeEngine } from '@dovetail-ts/crdt-automerge'
import { loroEngine } from '@dovetail-ts/crdt-loro'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import type { YjsDocHandle } from '@dovetail-ts/crdt-yjs'
import { pipe, pipeAwareness } from '@inlay-ts/conformance'
import { codeSync, mountCode, safeAwareness } from '../src/index.ts'

const open: DocHandle[] = []
const stops: (() => void)[] = []
afterEach(() => {
  for (const stop of stops.splice(0)) stop()
  for (const handle of open.splice(0)) handle.destroy()
  document.body.innerHTML = ''
})

/** Two Yjs documents that send each update to the other, with a user in each awareness. */
function peers() {
  const engine = yjsEngine()
  const [a, b] = [engine.create(), engine.create()]
  open.push(a, b)
  stops.push(pipe(a, b))
  a.awareness.setLocalStateField('user', { id: 'ana', name: 'Ana', color: '#1d4ed8' })
  b.awareness.setLocalStateField('user', { id: 'ben', name: 'Ben', color: '#b91c1c' })
  return { a, b }
}

/** Mounts the editor of `handle` in a new element, and gives its view. */
function editor(handle: DocHandle): EditorView {
  const element = document.createElement('div')
  document.body.append(element)
  stops.push(mountCode(handle)(element))
  const view = EditorView.findFromDOM(element.querySelector('.cm-editor') as HTMLElement)
  if (!view) throw new Error('No editor.')
  return view
}

describe('mountCode', () => {
  it('shows the text of the document, and an edit in one editor shows in the other (FR-4)', () => {
    const { a, b } = peers()
    a.text('code').insert(0, 'let x = 1')
    const ana = editor(a)
    const ben = editor(b)
    expect(ana.state.doc.toString()).toBe('let x = 1')
    expect(ben.state.doc.toString()).toBe('let x = 1')
    ana.dispatch({ changes: { from: 9, insert: '\nlet y = 2' } })
    ben.dispatch({ changes: { from: 0, insert: '// two\n' } })
    expect(b.text('code').toString()).toBe('// two\nlet x = 1\nlet y = 2')
    expect(ana.state.doc.toString()).toBe('// two\nlet x = 1\nlet y = 2')
    expect(ben.state.doc.toString()).toBe(ana.state.doc.toString())
  })

  it('writes the cursor of the local user to the awareness of the document', () => {
    const { a } = peers()
    a.text('code').insert(0, 'abc')
    const ana = editor(a)
    ana.focus()
    ana.dispatch({ selection: { anchor: 2 } })
    const local = (a as YjsDocHandle).yAwareness.getLocalState()
    expect(local?.['user']).toMatchObject({ name: 'Ana' })
    expect(local?.['cursor']).toBeTruthy()
    // The same state is the Dovetail awareness, which the room sends to the other clients.
    expect(a.awareness.getLocalState()?.['cursor']).toBeTruthy()
  })
})

describe('codeSync', () => {
  it('throws the CapabilityError of Dovetail on Loro and Automerge (FR-4)', () => {
    for (const engine of [loroEngine(), automergeEngine()]) {
      const handle = engine.create()
      open.push(handle)
      expect(() => codeSync(handle)).toThrow(CapabilityError)
      // The check runs in the element, so a component can show the message.
      const mount = mountCode(handle)
      expect(() => mount(document.createElement('div'))).toThrow(/does not support "code"/)
    }
  })
})

describe('mountCode label', () => {
  it('gives the text box the accessible name', () => {
    const { a } = peers()
    const element = document.createElement('div')
    stops.push(mountCode(a)(element, 'main.js'))
    expect(element.querySelector('[role="textbox"]')?.getAttribute('aria-label')).toBe('main.js')
  })
})

describe('safeAwareness', () => {
  it('gives a remote colour to CodeMirror only when it is a hex colour', () => {
    const { a, b } = peers()
    stops.push(pipeAwareness(a.awareness, b.awareness))
    const bad = 'red;background:url(https://evil.example/x)'
    b.awareness.setLocalStateField('user', { name: 'Ben', color: bad, colorLight: bad })
    const states = safeAwareness((a as YjsDocHandle).yAwareness).getStates()
    const ben = [...states.values()].find(state => state['user']?.name === 'Ben')
    expect(ben?.['user']).toEqual({ name: 'Ben', color: '#30bced', colorLight: '#30bced33' })
    const ana = [...states.values()].find(state => state['user']?.name === 'Ana')
    expect(ana?.['user']).toMatchObject({ color: '#1d4ed8', colorLight: '#1d4ed833' })
  })
})
