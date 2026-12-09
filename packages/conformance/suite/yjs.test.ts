import { describe } from 'vitest'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { formSuite } from './form.ts'
import { kindsSuite } from './kinds.ts'
import { pollSuite } from './poll.ts'
import { recordsSuite } from './records.ts'

describe('Yjs', () => {
  recordsSuite(() => yjsEngine())
  kindsSuite(() => yjsEngine())
  pollSuite(() => yjsEngine())
  formSuite(() => yjsEngine())
})
