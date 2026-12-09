// The kind registry on each engine (FR-1): `createDoc` writes the kind into `inlay:meta`, and
// `openDoc` checks it.
import { afterEach, describe, expect, it } from 'vitest'
import { CapabilityError, createDoc, KindError, META, openDoc } from '@inlay-ts/core'
import type { DocEngine, DocHandle } from '@dovetail-ts/crdt'
import { sync } from '../src/index.ts'

/** Runs the kind tests on the documents of `engine`. */
export function kindsSuite(engine: () => DocEngine): void {
  const open: DocHandle[] = []
  const make = () => {
    const handle = engine().create()
    open.push(handle)
    return handle
  }

  afterEach(() => {
    for (const handle of open.splice(0)) handle.destroy()
  })

  describe('kinds', () => {
    it('write the kind and the version into inlay:meta, and a peer reads them (FR-1)', () => {
      const a = make()
      createDoc(a, 'board')
      expect(META).toBe('inlay:meta')
      expect(a.map(META).get('kind')).toBe('board')
      expect(a.map(META).get('version')).toBe(1)
      const b = make()
      sync(a, b)
      expect(b.map(META).get('kind')).toBe('board')
      // The board is the map of its cards, for `board()` of `@inlay-ts/lattice`.
      openDoc(b, 'board').set('c1', { id: 'c1', rank: 'V' })
      expect(b.map('records:board').get('c1')).toEqual({ id: 'c1', rank: 'V' })
    })

    it('refuse to open a document of a different kind, with both kinds (FR-1)', () => {
      const handle = make()
      createDoc(handle, 'poll')
      expect(() => openDoc(handle, 'board')).toThrow(KindError)
      expect(() => openDoc(handle, 'board')).toThrow(/board.*poll|poll.*board/)
      const error = catchError(() => openDoc(handle, 'board'))
      expect(error).toMatchObject({ expected: 'board', actual: 'poll' })
    })

    it('refuse to open a document with no kind', () => {
      const error = catchError(() => openDoc(make(), 'outline'))
      expect(error).toBeInstanceOf(KindError)
      expect(error).toMatchObject({ expected: 'outline', actual: null })
    })

    it('refuse to make a document of a different kind again', () => {
      const handle = make()
      createDoc(handle, 'outline')
      expect(() => createDoc(handle, 'board')).toThrow(KindError)
      expect(handle.map(META).get('kind')).toBe('outline')
    })

    it('refuse a kind that needs a capability that the engine does not have (FR-1)', () => {
      const handle = make()
      // Dovetail 2.0 gives `code` to Yjs only. Loro and Automerge refuse it.
      expect(handle.engine.capabilities.code).toBe(handle.engine.name === 'yjs')
      const error = catchError(() => createDoc(handle, 'code'))
      if (handle.engine.capabilities.code) {
        expect(error).toBeUndefined()
        expect(handle.map(META).get('kind')).toBe('code')
      } else {
        expect(error).toBeInstanceOf(CapabilityError)
        expect(error).toMatchObject({ engine: handle.engine.name, capability: 'code' })
        expect(handle.map(META).get('kind')).toBeUndefined()
      }
      const slides = catchError(() => createDoc(make(), 'slides'))
      if (handle.engine.capabilities.tiptap) expect(slides).toBeUndefined()
      else expect(slides).toMatchObject({ engine: handle.engine.name, capability: 'tiptap' })
    })
  })
}

function catchError(run: () => unknown): unknown {
  try {
    run()
  } catch (error) {
    return error
  }
  return undefined
}
