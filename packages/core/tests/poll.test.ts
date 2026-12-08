import { describe, expect, it } from 'vitest'
import { MemoryMap, Poll } from '../src/index.ts'
import type { RecordMap } from '../src/index.ts'

function memoryDoc() {
  const maps = new Map<string, RecordMap>()
  return {
    map(name: string): RecordMap {
      const map = maps.get(name) ?? new MemoryMap()
      maps.set(name, map)
      return map
    },
  }
}

const days = [
  { id: 'tue', label: 'Tuesday' },
  { id: 'thu', label: 'Thursday' },
]

describe('Poll', () => {
  it('keeps one vote for each user: a new vote replaces the old one (FR-8)', () => {
    const poll = new Poll(memoryDoc())
    poll.setup('Which day?', days)
    poll.vote('ana', 'tue')
    poll.vote('ana', 'thu')
    expect(poll.tally()).toEqual({ tue: 0, thu: 1 })
    expect(poll.voteOf('ana')).toBe('thu')
    poll.unvote('ana')
    expect(poll.tally()).toEqual({ tue: 0, thu: 0 })
  })

  it('refuses a vote when the poll is closed, or for an option that is not there', () => {
    const poll = new Poll(memoryDoc())
    poll.setup('Which day?', days)
    expect(() => poll.vote('ana', 'fri')).toThrow(/no option/)
    poll.close()
    expect(poll.state().closed).toBe(true)
    expect(() => poll.vote('ana', 'tue')).toThrow(/closed/)
    poll.open()
    poll.vote('ana', 'tue')
    expect(poll.tally()).toEqual({ tue: 1, thu: 0 })
  })

  it('does not count a vote that is not valid, from a peer', () => {
    const doc = memoryDoc()
    const poll = new Poll(doc, 'lunch')
    poll.setup('Which day?', days)
    doc.map('votes:lunch').set('ben', 'fri')
    doc.map('votes:lunch').set('chi', 3)
    expect(poll.tally()).toEqual({ tue: 0, thu: 0 })
    expect(poll.voteOf('chi')).toBeNull()
  })

  it('refuses two options with one id', () => {
    expect(() => new Poll(memoryDoc()).setup('Q', [days[0]!, days[0]!])).toThrow(/own id/)
  })

  it('tells the listeners about changes of the poll and the votes', () => {
    const poll = new Poll(memoryDoc())
    let changes = 0
    const stop = poll.onChange(() => changes++)
    poll.setup('Which day?', days)
    poll.vote('ana', 'tue')
    stop()
    poll.close()
    expect(changes).toBe(4)
  })
})
