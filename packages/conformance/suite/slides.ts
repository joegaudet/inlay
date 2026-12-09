// Slides on an engine with Tiptap (FR-7): a move of a slide writes only its record, so the body
// of the slide, in its own Tiptap field `slide:<id>`, keeps the text of a concurrent edit.
import { afterEach, describe, expect, it } from 'vitest'
import { createDoc, openDoc, slideField } from '@inlay-ts/core'
import type { DocEngine, DocHandle } from '@dovetail-ts/crdt'
import { sync } from '../src/index.ts'

/** Writes `text` into the Tiptap field `field`, as the Tiptap binding of the engine stores it. */
export type WriteBody = (handle: DocHandle, field: string, text: string) => void
/** Reads the text that `WriteBody` wrote. */
export type ReadBody = (handle: DocHandle, field: string) => string | undefined

/** Runs the slide tests on the documents of `engine`. */
export function slidesSuite(engine: () => DocEngine, write: WriteBody, read: ReadBody): void {
  const open: DocHandle[] = []
  afterEach(() => {
    for (const handle of open.splice(0)) handle.destroy()
  })

  describe('slides', () => {
    it('keep the text of Ben when Ana moves his slide at the same time (FR-7)', () => {
      const ana = engine().create()
      open.push(ana)
      const deck = createDoc(ana, 'slides')
      for (const id of ['s1', 's2', 's3']) deck.put({ id, title: id })
      const ben = engine().load(ana.snapshot())
      open.push(ben)
      openDoc(ana, 'slides').move('s3', { before: 's1' })
      write(ben, slideField('s3'), 'Text of Ben')
      sync(ana, ben)
      for (const handle of [ana, ben]) {
        const order = openDoc(handle, 'slides')
          .children(null)
          .map(slide => slide.id)
        expect(order).toEqual(['s3', 's1', 's2'])
        expect(read(handle, slideField('s3'))).toBe('Text of Ben')
      }
    })
  })
}
