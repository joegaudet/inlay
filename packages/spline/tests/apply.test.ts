import { describe, expect, it } from 'vitest'
import { MemoryMap, records } from '@inlay-ts/core'
import { applyEdgeChanges, applyNodeChanges, splineSync } from '../src/index.ts'
import type { WhiteboardEdge, WhiteboardNode } from '../src/index.ts'

const node = (id: string, x = 0): WhiteboardNode => ({ id, position: { x, y: 0 }, data: {} })

describe('applyNodeChanges', () => {
  it('applies adds, replaces, removes, moves, sizes, data and selections, and keeps the order', () => {
    const nodes = [node('a'), node('b'), node('c')]
    const next = applyNodeChanges(nodes, [
      { type: 'position', id: 'a', position: { x: 5, y: 6 }, dragging: true },
      { type: 'dimensions', id: 'b', dimensions: { width: 10, height: 20 } },
      { type: 'select', id: 'b', selected: true },
      { type: 'data', id: 'c', data: { label: 'C' } },
      { type: 'remove', id: 'c' },
      { type: 'add', id: 'd', item: node('d', 9) },
      { type: 'replace', id: 'a', item: { ...node('a', 7), data: { label: 'A' } } },
    ])
    expect(next.map(n => n.id)).toEqual(['a', 'b', 'd'])
    expect(next[0]).toEqual({ ...node('a', 7), data: { label: 'A' } })
    expect(next[1]).toMatchObject({ measured: { width: 10, height: 20 }, selected: true })
    expect(next[2]).toEqual(node('d', 9))
    expect(nodes[1]).toEqual(node('b'))
  })

  it('keeps the same object for a node with no change, so Spline renders only the changed node', () => {
    const nodes = [node('a'), node('b')]
    const next = applyNodeChanges(nodes, [{ type: 'position', id: 'a', position: { x: 1, y: 1 } }])
    expect(next[1]).toBe(nodes[1])
    expect(applyNodeChanges(nodes, [])).toBe(nodes)
  })
})

describe('applyEdgeChanges', () => {
  it('applies adds, removes and selections', () => {
    const edges: WhiteboardEdge[] = [{ id: 'e1', source: 'a', target: 'b' }]
    const next = applyEdgeChanges(edges, [
      { type: 'select', id: 'e1', selected: true },
      { type: 'add', id: 'e2', item: { id: 'e2', source: 'b', target: 'c' } },
    ])
    expect(next).toEqual([
      { id: 'e1', source: 'a', target: 'b', selected: true },
      { id: 'e2', source: 'b', target: 'c' },
    ])
    expect(applyEdgeChanges(next, [{ type: 'remove', id: 'e1' }]).map(e => e.id)).toEqual(['e2'])
  })
})

describe('splineSync and data that is not JSON', () => {
  it('writes no node and no data change with data that is not JSON', () => {
    const board = records(new MemoryMap())
    const sync = splineSync(board)
    sync.onNodesChange([
      {
        type: 'add',
        id: 'a',
        item: { id: 'a', position: { x: 0, y: 0 }, data: { at: new Date() } },
      },
      { type: 'add', id: 'b', item: { id: 'b', position: { x: 0, y: 0 }, data: { label: 'B' } } },
      { type: 'data', id: 'b', data: { run: () => 1 } },
    ])
    expect(board.all().map(record => [record.id, record['data']])).toEqual([['b', { label: 'B' }]])
  })
})
