import { describe, expect, it } from 'vitest'
import { MemoryMap } from '@inlay-ts/core'
import { board, compareBoardRanks } from '../src/index.ts'

/** A board map with the cards `ids` in the lane `todo`, in that order. */
function lane(...ids: string[]) {
  const map = new MemoryMap()
  const cards = board(map, { lane: 'status' })
  for (const id of ids) cards.add({ id, status: 'todo' })
  return { map, cards }
}

const order = (cards: ReturnType<typeof board>, status = 'todo') =>
  cards
    .items()
    .filter(card => card['status'] === status)
    .map(card => card.id)

describe('board', () => {
  it('adds cards to the end of their lane, with a string rank', () => {
    const { cards } = lane('a', 'b', 'c')
    expect(order(cards)).toEqual(['a', 'b', 'c'])
    expect(cards.items().every(card => typeof card['rank'] === 'string')).toBe(true)
  })

  it('moves a card to the second place 100 times (FR-5)', async () => {
    const { cards } = lane('a', 'b', 'c')
    for (let move = 0; move < 100; move++) {
      const id = order(cards)[move % 2 ? 0 : 2]!
      const item = cards.items().find(card => card.id === id)!
      await cards.move(item, 'todo', 1, 'todo')
      expect(order(cards)[1]).toBe(id)
    }
  })

  it('moves a card to another lane, at the place of the drop', async () => {
    const { cards } = lane('a', 'b')
    cards.add({ id: 'x', status: 'doing' })
    cards.add({ id: 'y', status: 'doing' })
    const a = cards.items().find(card => card.id === 'a')!
    await cards.move(a, 'doing', 1, 'todo')
    expect(order(cards)).toEqual(['b'])
    expect(order(cards, 'doing')).toEqual(['x', 'a', 'y'])
  })

  it('gives a moved card a string rank in a lane of number ranks, and keeps the old order (FR-5)', async () => {
    const map = new MemoryMap({
      n1: { id: 'n1', status: 'doing', rank: 2 },
      n2: { id: 'n2', status: 'doing', rank: 10 },
      n3: { id: 'n3', status: 'doing', rank: 1.5 },
    })
    const cards = board(map, { lane: 'status' })
    cards.add({ id: 'a', status: 'todo' })
    expect(order(cards, 'doing')).toEqual(['n3', 'n1', 'n2'])
    const a = cards.items().find(card => card.id === 'a')!
    await cards.move(a, 'doing', 3, 'todo')
    expect(order(cards, 'doing')).toEqual(['n3', 'n1', 'n2', 'a'])
    expect(typeof map.get('a') === 'object' && (map.get('a') as { rank: unknown }).rank).toBeTypeOf(
      'string',
    )
    // A drop between two number ranks goes to the first place after the number ranks.
    const n3 = cards.items().find(card => card.id === 'n3')!
    await cards.move(n3, 'doing', 0, 'doing')
    expect(order(cards, 'doing')).toEqual(['n1', 'n2', 'n3', 'a'])
  })

  it('ignores map values that are not cards', () => {
    const map = new MemoryMap({
      x: 'text',
      y: { id: 'z', status: 'todo', rank: 'V' },
      w: { id: 'w', status: 'todo', rank: true },
    })
    expect(board(map, { lane: 'status' }).items()).toEqual([])
  })

  it('rejects a move of a card that is not in the map', async () => {
    const { cards } = lane('a')
    await expect(cards.move({ id: 'gone' }, 'todo', 0, 'todo')).rejects.toThrow(/no card/)
  })
})

describe('compareBoardRanks', () => {
  it('sorts number ranks first, by value, then string ranks', () => {
    expect(['b', 3, 'a', 1].sort(compareBoardRanks)).toEqual([1, 3, 'a', 'b'])
  })
})

describe('board with ranks from a peer', () => {
  it('ignores a card whose string rank is not valid, and keeps number ranks (review 6)', async () => {
    const map = new MemoryMap({
      a: { id: 'a', status: 'todo', rank: 'V' },
      n: { id: 'n', status: 'todo', rank: 2 },
      bad: { id: 'bad', status: 'todo', rank: 'a0' },
      empty: { id: 'empty', status: 'todo', rank: '' },
    })
    const cards = board(map, { lane: 'status' })
    expect(order(cards)).toEqual(['n', 'a'])
    await expect(cards.move({ id: 'a' }, 'todo', 0, 'todo')).resolves.toBeUndefined()
    expect(() => cards.add({ id: 'c', status: 'todo' })).not.toThrow()
  })
})
