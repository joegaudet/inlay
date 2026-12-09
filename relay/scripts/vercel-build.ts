// Builds the deploy of the relay (ADR 0003) in `.vercel/output`, with the Build Output API, as
// Lumberyard does:
//
// - `functions/index.func/`: one Node function. `index.mjs` is `api/index.ts` with its packages,
//   in one file, so no TypeScript runs on Vercel.
// - `config.json`: each path goes to the function, and the job of Vercel Cron.
//
// Run it in `relay/`: `pnpm build`. `node scripts/vercel-build.ts <dir>` writes to `<dir>`.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const relay = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** The job of Vercel Cron: the purge of the old rooms (`PURGE_PATH`). */
export const CRONS = [{ path: '/api/cron/purge', schedule: '17 3 * * *' }]

/** The longest run of the function, in seconds: the limit of the Vercel Hobby plan. */
export const MAX_DURATION = 300

/** Writes the Build Output API files to `out`. */
export async function buildRelay(out = join(relay, '.vercel', 'output')): Promise<string> {
  const fn = join(out, 'functions', 'index.func')
  await rm(out, { recursive: true, force: true })
  await mkdir(fn, { recursive: true })
  await build({
    entryPoints: [join(relay, 'api', 'index.ts')],
    outfile: join(fn, 'index.mjs'),
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    // Optional native parts of `pg` and `ws`, and PGlite of the tests.
    external: ['@electric-sql/pglite', 'pg-native', 'bufferutil', 'utf-8-validate'],
    // Some packages call `require` for the modules of Node.
    banner: {
      js: "import { createRequire as __relayRequire } from 'node:module'; const require = __relayRequire(import.meta.url);",
    },
    legalComments: 'none',
    logLevel: 'warning',
  })
  const vcConfig = {
    runtime: 'nodejs24.x',
    handler: 'index.mjs',
    launcherType: 'Nodejs',
    shouldAddHelpers: false,
    supportsResponseStreaming: true,
    maxDuration: MAX_DURATION,
  }
  await writeFile(join(fn, '.vc-config.json'), JSON.stringify(vcConfig, null, 2))
  const config = { version: 3, routes: [{ src: '/(.*)', dest: '/index' }], crons: CRONS }
  await writeFile(join(out, 'config.json'), JSON.stringify(config, null, 2))
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`vercel-build: wrote ${await buildRelay(process.argv[2])}`)
}
