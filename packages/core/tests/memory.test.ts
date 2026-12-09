import { describe, expect, it } from 'vitest'
import { MemoryAwareness, MemoryMap, selections, setSelection } from '../src/index.ts'

describe('MemoryMap', () => {
  it('keeps JSON values and tells the listeners the keys and the origin', () => {
    const map = new MemoryMap()
    const seen: [string[], unknown][] = []
    const stop = map.onChange((keys, origin) => seen.push([keys, origin]))
    map.set('a', { x: 1 }, 'me')
    map.delete('a')
    stop()
    map.set('b', 2)
    expect(map.entries()).toEqual([['b', 2]])
    expect(map.get('a')).toBeUndefined()
    expect(seen).toEqual([
      [['a'], 'me'],
      [['a'], undefined],
    ])
  })

  it('gives a copy of a value, so a change to the copy does not change the map', () => {
    const map = new MemoryMap({ a: { tags: ['x'] } })
    const value = map.get('a') as { tags: string[] }
    value.tags.push('y')
    expect(map.get('a')).toEqual({ tags: ['x'] })
  })
})

describe('MemoryAwareness', () => {
  it('keeps the local state and the states of peers, and tells the listeners', () => {
    const awareness = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    let changes = 0
    awareness.onChange(() => changes++)
    setSelection(awareness, { field: 'title' })
    awareness.peer('c2', {
      user: { id: 'ben', name: 'Ben', color: '#b91c1c' },
      selection: { field: 'title' },
    })
    expect(selections(awareness)).toEqual([
      {
        clientId: 'c2',
        user: { id: 'ben', name: 'Ben', color: '#b91c1c' },
        value: { field: 'title' },
      },
    ])
    awareness.leave('c2')
    expect(selections(awareness)).toEqual([])
    expect(changes).toBe(3)
  })
})
