import { describe, expect, it } from 'vitest'
import { MemoryAwareness, MemoryMap, selections } from '@inlay-ts/core'
import { focusField, formAnswers } from '../src/index.ts'

describe('formAnswers', () => {
  it('gives a plain object of the answers, keyed by field id', () => {
    const map = new MemoryMap({ title: 'Plan', details: 'Write it' })
    const form = formAnswers(map)
    expect(form.answers).toEqual({ title: 'Plan', details: 'Write it' })
    expect(form.adapter.get(form.answers, 'title')).toBe('Plan')
  })

  it('writes each local change to its key in the map, with the origin', () => {
    const map = new MemoryMap()
    const origins: unknown[] = []
    map.onChange((_, origin) => origins.push(origin))
    const form = formAnswers(map, { origin: 'ana' })
    form.adapter.set(form.answers, 'title', 'Plan')
    form.adapter.set(form.answers, 'tags', ['a', 'b'])
    form.adapter.set(form.answers, 'tags', undefined)
    expect(map.entries()).toEqual([['title', 'Plan']])
    expect(form.answers).toEqual({ title: 'Plan', tags: undefined })
    expect(origins).toEqual(['ana', 'ana', 'ana'])
  })

  it('refuses a value that is not JSON, and does not change the map', () => {
    const map = new MemoryMap()
    const form = formAnswers(map)
    expect(() => form.adapter.set(form.answers, 'due', new Date(0))).toThrow(TypeError)
    expect(() => form.adapter.set(form.answers, 'n', Number.NaN)).toThrow(TypeError)
    expect(map.entries()).toEqual([])
  })

  it('copies each remote change into the object with the write function, until it stops', () => {
    const map = new MemoryMap()
    const writes: string[] = []
    const form = formAnswers(map, {
      write: (answers, key, value) => {
        writes.push(key)
        answers[key] = value
      },
    })
    map.set('details', 'From Ben', 'remote')
    map.delete('details', 'remote')
    form.stop()
    map.set('title', 'Late', 'remote')
    expect(form.answers).toEqual({ details: undefined })
    expect(writes).toEqual(['details', 'details'])
  })
})

describe('focusField', () => {
  it('writes the field that the person edits to presence, and null removes it (FR-9)', () => {
    const ben = new MemoryAwareness({ id: 'ben', name: 'Ben', color: '#b91c1c' })
    focusField(ben, 'details')
    const ana = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    ana.peer('ben', ben.getStates().get(ben.clientId)!)
    expect(selections(ana).map(peer => [peer.user.name, peer.value])).toEqual([
      ['Ben', { field: 'details' }],
    ])
    focusField(ben, null)
    ana.peer('ben', ben.getStates().get(ben.clientId)!)
    expect(selections(ana)).toEqual([])
  })
})

describe('formAnswers and the Formwright form life cycle', () => {
  it('has a rollback that writes nothing, so a person who leaves keeps the edits of peers (review 1)', () => {
    const map = new MemoryMap({ title: 'Plan' })
    const form = formAnswers(map, { origin: 'ana' })
    map.set('title', 'From Ben', 'remote')
    const writes: string[][] = []
    map.onChange(keys => writes.push(keys))
    // Formwright calls `rollback` (when it is there) in place of `set` for each baseline value,
    // when a dirty form is destroyed or reset.
    form.adapter.rollback(form.answers)
    expect(writes).toEqual([])
    expect(map.get('title')).toBe('From Ben')
    expect(form.answers['title']).toBe('From Ben')
  })

  it('refuses a nested model or a dotted path, because the answers are flat in 0.1 (review 2)', () => {
    const map = new MemoryMap()
    const form = formAnswers(map)
    expect(() => form.adapter.set({}, 'city', 'Oslo')).toThrow(/flat/)
    expect(() => form.adapter.get({}, 'city')).toThrow(/flat/)
    expect(() => form.adapter.set(form.answers, 'address.city', 'Oslo')).toThrow(/flat/)
    expect(() => form.adapter.get(form.answers, 'address.city')).toThrow(/flat/)
    expect(map.entries()).toEqual([])
  })
})

describe('formAnswers read', () => {
  it('reads each value with `read`, so Ember can track the read (give `get` of @ember/object)', () => {
    const reads: string[] = []
    const form = formAnswers(new MemoryMap({ title: 'Lunch' }), {
      read: (answers, key) => {
        reads.push(key)
        return answers[key]
      },
    })
    expect(form.adapter.get(form.answers, 'title')).toBe('Lunch')
    expect(reads).toEqual(['title'])
  })
})
