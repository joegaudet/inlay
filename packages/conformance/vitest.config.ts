import { join } from 'node:path'
import { defineConfig } from 'vitest/config'
import root from '../../vitest.config.ts'

// `pnpm conformance`: the record convergence suite in `suite/`, on each Dovetail CRDT engine,
// with the aliases and plugins of the root config. Work item I3 adds the suite. Until then the
// run passes with no test file; I3 removes `passWithNoTests`.
export default defineConfig({
  ...root,
  root: join(import.meta.dirname, '../..'),
  test: {
    ...root.test,
    include: ['packages/conformance/suite/**/*.test.ts'],
    passWithNoTests: true,
  },
})
