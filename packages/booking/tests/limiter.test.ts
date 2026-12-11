import { describe, expect, it } from 'vitest'
import { createMemoryRateLimiter } from '../src/index.ts'

const rule = { limit: 2, windowMs: 1000 }

describe('createMemoryRateLimiter', () => {
  it('allows the limit in one window, then refuses and gives the time to wait', () => {
    const limiter = createMemoryRateLimiter()
    expect(limiter.take('a', rule, 0)).toEqual({ allowed: true, retryAfterMs: 0 })
    expect(limiter.take('a', rule, 100)).toEqual({ allowed: true, retryAfterMs: 0 })
    expect(limiter.take('a', rule, 400)).toEqual({ allowed: false, retryAfterMs: 600 })
  })

  it('allows again in the next window', () => {
    const limiter = createMemoryRateLimiter()
    for (const now of [0, 1, 2]) limiter.take('a', rule, now)
    expect(limiter.take('a', rule, 999).allowed).toBe(false)
    expect(limiter.take('a', rule, 1000).allowed).toBe(true)
  })

  it('counts each key apart', () => {
    const limiter = createMemoryRateLimiter()
    for (const now of [0, 1, 2]) limiter.take('a', rule, now)
    expect(limiter.take('b', rule, 3).allowed).toBe(true)
  })

  it('refuses each request for a limit of zero', () => {
    expect(createMemoryRateLimiter().take('a', { limit: 0, windowMs: 1000 }, 0).allowed).toBe(false)
  })

  it('keeps no more than its number of keys: it removes the ended windows first', () => {
    const limiter = createMemoryRateLimiter({ maxKeys: 2 })
    limiter.take('old', rule, 0)
    limiter.take('a', rule, 900)
    limiter.take('a', rule, 901)
    // The window of `old` ended. The window of `a` did not.
    limiter.take('b', rule, 1500)
    expect(limiter.take('a', rule, 1501).allowed).toBe(false)
    // With no ended window, the oldest key goes.
    limiter.take('c', rule, 1502)
    expect(limiter.take('a', rule, 1503).allowed).toBe(true)
  })
})
