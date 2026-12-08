import { describe } from 'vitest'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { kindsSuite } from './kinds.ts'
import { recordsSuite } from './records.ts'

describe('Yjs', () => {
  recordsSuite(() => yjsEngine())
  kindsSuite(() => yjsEngine())
})
