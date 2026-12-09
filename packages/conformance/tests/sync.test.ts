import { describe, expect, it } from 'vitest'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, pipeAwareness, REMOTE, sync } from '../src/index.ts'

describe('pipe and sync', () => {
  it('pipe sends each local change to the other peer until it stops', () => {
    const a = yjsEngine().create()
    const b = yjsEngine().create()
    const origins: unknown[] = []
    b.onUpdate((_, origin) => origins.push(origin))
    const stop = pipe(a, b)
    a.map('m').set('k', 1)
    b.map('m').set('j', 2)
    expect(a.map('m').get('j')).toBe(2)
    expect(b.map('m').get('k')).toBe(1)
    expect(origins).toContain(REMOTE)
    stop()
    a.map('m').set('k', 3)
    expect(b.map('m').get('k')).toBe(1)
  })

  it('sync gives each peer the changes that it does not have', () => {
    const a = yjsEngine().create()
    const b = yjsEngine().create()
    a.map('m').set('a', 1)
    b.map('m').set('b', 2)
    sync(a, b)
    expect(a.map('m').entries().sort()).toEqual([
      ['a', 1],
      ['b', 2],
    ])
    expect(b.map('m').entries().sort()).toEqual(a.map('m').entries().sort())
  })
})

describe('pipeAwareness', () => {
  it('sends the local state of each awareness to the other, and the stop removes it', () => {
    const a = yjsEngine().create()
    const b = yjsEngine().create()
    a.awareness.setLocalStateField('user', { id: 'ana', name: 'Ana', color: '#1d4ed8' })
    const stop = pipeAwareness(a.awareness, b.awareness)
    b.awareness.setLocalStateField('user', { id: 'ben', name: 'Ben', color: '#b91c1c' })
    const names = (handle: typeof a) =>
      [...handle.awareness.getStates().values()].map(
        state => (state['user'] as { name: string }).name,
      )
    expect(names(b).sort()).toEqual(['Ana', 'Ben'])
    a.awareness.setLocalStateField('view', 1)
    expect(names(a).sort()).toEqual(['Ana', 'Ben'])
    expect(b.awareness.getStates().get(a.awareness.clientId)?.['view']).toBe(1)
    stop()
    expect(names(b)).toEqual(['Ben'])
    a.destroy()
    b.destroy()
  })
})
