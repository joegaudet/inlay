import { describe, expect, it } from 'vitest'
import { MemoryAwareness, MemoryMap, records, selections } from '@inlay-ts/core'
import { fromJsonCanvas, splineSync, toJsonCanvas } from '../src/index.ts'
import type { SplineChanges } from '../src/index.ts'

const board = () => records(new MemoryMap())

describe('splineSync', () => {
  it('writes adds, moves, user resizes, data and removes, and not the measured size', () => {
    const whiteboard = board()
    const sync = splineSync(whiteboard, { origin: 'ana' })
    sync.onNodesChange([
      {
        type: 'add',
        id: 'n1',
        item: { id: 'n1', position: { x: 0, y: 0 }, data: { label: 'A' }, selected: true },
      },
      { type: 'add', id: 'n2', item: { id: 'n2', position: { x: 9, y: 9 }, data: {} } },
    ])
    sync.onEdgesChange([
      { type: 'add', id: 'e1', item: { id: 'e1', source: 'n1', target: 'n2', label: 'to' } },
    ])
    sync.onNodesChange([
      { type: 'position', id: 'n1', position: { x: 40, y: 20 }, dragging: true },
      { type: 'dimensions', id: 'n1', dimensions: { width: 100, height: 50 } },
      { type: 'dimensions', id: 'n2', dimensions: { width: 80, height: 30 }, resizing: true },
      { type: 'data', id: 'n2', data: { label: 'B' } },
    ])
    expect(sync.nodes()).toEqual([
      { id: 'n1', position: { x: 40, y: 20 }, data: { label: 'A' } },
      { id: 'n2', position: { x: 9, y: 9 }, data: { label: 'B' }, width: 80, height: 30 },
    ])
    expect(sync.edges()).toEqual([{ id: 'e1', source: 'n1', target: 'n2', label: 'to' }])
    sync.onNodesChange([{ type: 'remove', id: 'n2' }])
    sync.onEdgesChange([{ type: 'remove', id: 'e1' }])
    expect(sync.nodes().map(node => node.id)).toEqual(['n1'])
    expect(sync.edges()).toEqual([])
  })

  it('sends a selection to presence only, and the document does not change (FR-6)', () => {
    const whiteboard = board()
    whiteboard.put({ id: 'n1', element: 'node', position: { x: 0, y: 0 }, data: {} })
    const writes: string[][] = []
    whiteboard.onChange(ids => writes.push(ids))
    const ana = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
    const sync = splineSync(whiteboard, { awareness: ana })
    sync.onNodesChange([{ type: 'select', id: 'n1', selected: true }])
    expect(writes).toEqual([])
    const ben = new MemoryAwareness({ id: 'ben', name: 'Ben', color: '#b91c1c' })
    ben.peer('ana', ana.getStates().get(ana.clientId)!)
    expect(selections(ben).map(peer => peer.value)).toEqual([{ kind: 'whiteboard', ids: ['n1'] }])
    sync.onNodesChange([{ type: 'select', id: 'n1', selected: false }])
    expect(ana.getStates().get(ana.clientId)?.['selection'] ?? null).toBeNull()
  })

  it('gives each remote change as Spline changes, and not the local ones', () => {
    const whiteboard = board()
    const sync = splineSync(whiteboard, { origin: 'ana' })
    const seen: SplineChanges[] = []
    sync.subscribe(changes => seen.push(changes))
    sync.onNodesChange([
      { type: 'add', id: 'n1', item: { id: 'n1', position: { x: 0, y: 0 }, data: {} } },
    ])
    whiteboard.put({ id: 'n2', element: 'node', position: { x: 1, y: 1 }, data: {} }, {}, 'ben')
    whiteboard.patch('n1', { position: { x: 5, y: 5 } }, 'ben')
    whiteboard.put({ id: 'e1', element: 'edge', source: 'n1', target: 'n2' }, {}, 'ben')
    whiteboard.remove('e1', 'ben')
    sync.stop()
    whiteboard.remove('n2', 'ben')
    expect(seen).toEqual([
      {
        nodes: [{ type: 'add', id: 'n2', item: { id: 'n2', position: { x: 1, y: 1 }, data: {} } }],
        edges: [],
      },
      {
        nodes: [
          { type: 'replace', id: 'n1', item: { id: 'n1', position: { x: 5, y: 5 }, data: {} } },
        ],
        edges: [],
      },
      {
        nodes: [],
        edges: [{ type: 'add', id: 'e1', item: { id: 'e1', source: 'n1', target: 'n2' } }],
      },
      { nodes: [], edges: [{ type: 'remove', id: 'e1' }] },
    ])
  })
})

describe('JSON Canvas', () => {
  it('exports and imports 3 nodes and 2 edges, with the same nodes and edges (FR-6)', () => {
    const first = splineSync(board())
    first.onNodesChange(
      ['a', 'b', 'c'].map((id, i) => ({
        type: 'add' as const,
        id,
        item: { id, position: { x: i * 100, y: 0 }, data: { label: id.toUpperCase() } },
      })),
    )
    first.onEdgesChange([
      {
        type: 'add',
        id: 'ab',
        item: { id: 'ab', source: 'a', target: 'b', sourceHandle: 'right' },
      },
      { type: 'add', id: 'bc', item: { id: 'bc', source: 'b', target: 'c', label: 'then' } },
    ])
    const canvas = toJsonCanvas(first.board)
    expect(canvas.nodes[0]).toEqual({
      id: 'a',
      type: 'text',
      text: 'A',
      x: 0,
      y: 0,
      width: 200,
      height: 60,
    })
    expect(canvas.edges).toEqual([
      { id: 'ab', fromNode: 'a', toNode: 'b', fromSide: 'right' },
      { id: 'bc', fromNode: 'b', toNode: 'c', label: 'then' },
    ])
    const second = board()
    fromJsonCanvas(second, JSON.parse(JSON.stringify(canvas)))
    expect(toJsonCanvas(second)).toEqual(canvas)
    expect(
      splineSync(second)
        .nodes()
        .map(node => node.data),
    ).toEqual([{ label: 'A' }, { label: 'B' }, { label: 'C' }])
  })

  it('refuses a file that is not JSON Canvas, and writes nothing', () => {
    const whiteboard = board()
    const bad = [
      null,
      { nodes: 'x' },
      { nodes: [{ id: 'a', type: 'text', x: 0, y: 0, width: 1 }] },
      { nodes: [], edges: [{ id: 'e', fromNode: 'a', toNode: 'b' }] },
    ]
    for (const file of bad) expect(() => fromJsonCanvas(whiteboard, file)).toThrow(TypeError)
    expect(whiteboard.all()).toEqual([])
  })
})
