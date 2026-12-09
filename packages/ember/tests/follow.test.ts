import { describe, expect, it } from 'vitest'
import { FollowMachine, FollowState } from '../src/follow.ts'

describe('FollowMachine (ADR 0002)', () => {
  it('starts idle, follows a person and copies the view of the person', () => {
    const follow = new FollowMachine()
    expect(follow.state).toBe(FollowState.Idle)
    expect(follow.can.view).toBe(false)
    follow.follow('ben')
    expect(follow.state).toBe(FollowState.Following)
    expect(follow.person).toBe('ben')
    follow.view({ slide: 's2' })
    expect(follow.lastView).toEqual({ slide: 's2' })
    follow.follow('chi')
    expect(follow.person).toBe('chi')
    expect(follow.lastView).toBeNull()
  })

  it('stops when the user moves, when the person leaves, or on unfollow', () => {
    for (const stop of ['moved', 'left', 'unfollow'] as const) {
      const follow = new FollowMachine()
      follow.follow('ben')
      follow.view({ slide: 's2' })
      follow[stop]()
      expect(follow.state).toBe(FollowState.Idle)
      expect(follow.person).toBeNull()
      expect(follow.lastView).toBeNull()
    }
  })

  it('has no stop event when idle', () => {
    const follow = new FollowMachine()
    expect([follow.can.moved, follow.can.left, follow.can.unfollow]).toEqual([false, false, false])
  })
})
