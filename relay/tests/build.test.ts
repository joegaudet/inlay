import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildRelay } from '../scripts/vercel-build.ts'

describe('the Vercel build', { timeout: 60000 }, () => {
  it('writes one function of 300 s, the routes and the cron, and the bundle loads', async () => {
    const out = await buildRelay(await mkdtemp(join(tmpdir(), 'inlay-relay-')))
    const fn = join(out, 'functions', 'index.func')
    const vc = JSON.parse(await readFile(join(fn, '.vc-config.json'), 'utf8'))
    assert.equal(vc.maxDuration, 300)
    assert.equal(vc.handler, 'index.mjs')
    const config = JSON.parse(await readFile(join(out, 'config.json'), 'utf8'))
    assert.deepEqual(config.crons, [{ path: '/api/cron/purge', schedule: '17 3 * * *' }])
    assert.deepEqual(config.routes, [{ src: '/(.*)', dest: '/index' }])
    // Without the settings, the bundle stops at `readEnv`: all of its imports resolved.
    delete process.env['DATABASE_URL']
    await assert.rejects(import(pathToFileURL(join(fn, 'index.mjs')).href), /Set DATABASE_URL/)
  })
})
