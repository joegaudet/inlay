import { describe } from 'vitest'
import { automergeEngine } from '@dovetail-ts/crdt-automerge'
import { kindsSuite } from './kinds.ts'
import { recordsSuite } from './records.ts'

describe('Automerge', () => {
  recordsSuite(() => automergeEngine())
  kindsSuite(() => automergeEngine())
})
