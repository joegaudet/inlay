import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readEnv } from '../src/env.ts'

describe('readEnv', () => {
  it('refuses to start without DATABASE_URL or DATABASE_LISTEN_URL', () => {
    assert.throws(() => readEnv({}), /DATABASE_URL/)
    assert.throws(() => readEnv({ DATABASE_URL: 'postgres://pool' }), /DATABASE_LISTEN_URL/)
  })

  it('gives the two URLs and the cron secret', () => {
    const env = { DATABASE_URL: 'postgres://pool', DATABASE_LISTEN_URL: 'postgres://direct' }
    assert.deepEqual(readEnv({ ...env, CRON_SECRET: 's' }), {
      url: 'postgres://pool',
      listenUrl: 'postgres://direct',
      cronSecret: 's',
    })
  })
})
