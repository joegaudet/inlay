// Polls on each engine (FR-8): one vote for each user, also after two offline writes.
import { afterEach, describe, expect, it } from 'vitest'
import { createDoc, openDoc } from '@inlay-ts/core'
import type { DocEngine, DocHandle } from '@dovetail-ts/crdt'
import { sync } from '../src/index.ts'

/** Runs the poll tests on the documents of `engine`. */
export function pollSuite(engine: () => DocEngine): void {
  const open: DocHandle[] = []
  afterEach(() => {
    for (const handle of open.splice(0)) handle.destroy()
  })

  describe('polls', () => {
    it('keep one vote from a user who votes on two devices offline (FR-8)', () => {
      const laptop = engine().create()
      open.push(laptop)
      createDoc(laptop, 'poll').setup('Which day?', [
        { id: 'tue', label: 'Tuesday' },
        { id: 'thu', label: 'Thursday' },
      ])
      const phone = engine().load(laptop.snapshot())
      const ben = engine().create()
      open.push(phone, ben)
      sync(laptop, ben)
      openDoc(laptop, 'poll').vote('ana', 'tue')
      openDoc(phone, 'poll').vote('ana', 'thu')
      sync(laptop, phone)
      sync(phone, ben)
      sync(laptop, ben)
      const tallies = [laptop, phone, ben].map(handle => openDoc(handle, 'poll').tally())
      const votes = Object.values(tallies[0]!).reduce((sum, count) => sum + count, 0)
      expect(votes).toBe(1)
      expect(tallies[1]).toEqual(tallies[0])
      expect(tallies[2]).toEqual(tallies[0])
    })
  })
}
