// Forms on each engine (FR-9): two people who type in two fields at the same time keep both
// values, because each field is its own key of the map `answers`.
import { afterEach, describe, expect, it } from 'vitest'
import { createDoc } from '@inlay-ts/core'
import { formAnswers } from '@inlay-ts/formwright'
import type { DocEngine, DocHandle } from '@dovetail-ts/crdt'
import { sync } from '../src/index.ts'

/** Runs the form tests on the documents of `engine`. */
export function formSuite(engine: () => DocEngine): void {
  const open: DocHandle[] = []
  afterEach(() => {
    for (const handle of open.splice(0)) handle.destroy()
  })

  describe('forms', () => {
    it('keep both values when two people type in two fields at the same time (FR-9)', () => {
      const ana = engine().create()
      open.push(ana)
      createDoc(ana, 'form')
      const ben = engine().load(ana.snapshot())
      open.push(ben)
      const anas = formAnswers(ana.map('answers'))
      const bens = formAnswers(ben.map('answers'))
      anas.adapter.set(anas.answers, 'title', 'Plan the release')
      bens.adapter.set(bens.answers, 'details', 'Ship on Tuesday')
      sync(ana, ben)
      const expected = { title: 'Plan the release', details: 'Ship on Tuesday' }
      expect(anas.answers).toEqual(expected)
      expect(bens.answers).toEqual(expected)
      anas.stop()
      bens.stop()
    })
  })
}
