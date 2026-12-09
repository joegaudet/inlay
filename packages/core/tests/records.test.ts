import { describe, expect, it } from 'vitest'
import { isRank, MemoryMap, records } from '../src/index.ts'

describe('records', () => {
  it('ignores a remote record whose rank is not valid, so a later move works (review 6)', () => {
    const map = new MemoryMap({
      a: { id: 'a', rank: 'V', parent: null },
      bad0: { id: 'bad0', rank: 'a0', parent: null },
      empty: { id: 'empty', rank: '', parent: null },
      sign: { id: 'sign', rank: 'a-b', parent: null },
    })
    const items = records(map)
    expect(items.children(null).map(record => record.id)).toEqual(['a'])
    expect(items.get('bad0')).toBeUndefined()
    expect(() => items.put({ id: 'b' }, { after: 'a' })).not.toThrow()
    expect(items.children(null).map(record => record.id)).toEqual(['a', 'b'])
  })

  it('isRank accepts only the ranks that rankBetween can use', () => {
    expect(isRank('V')).toBe(true)
    expect(isRank('a01')).toBe(true)
    expect(isRank('a0')).toBe(false)
    expect(isRank('')).toBe(false)
    expect(isRank('a b')).toBe(false)
  })

  it('tree gives the children of each parent in one read, with the read rule', () => {
    let reads = 0
    const map = new MemoryMap()
    const entries = map.entries.bind(map)
    map.entries = () => {
      reads++
      return entries()
    }
    const items = records(map)
    items.put({ id: 'a' })
    items.put({ id: 'b' })
    items.put({ id: 'c' }, { parent: 'a' })
    map.set('orphan', { id: 'orphan', rank: 'z', parent: 'gone' })
    reads = 0
    const tree = items.tree()
    expect(reads).toBe(1)
    expect(tree.get(null)?.map(record => record.id)).toEqual(['a', 'b', 'orphan'])
    expect(tree.get('a')?.map(record => record.id)).toEqual(['c'])
  })
})
