import { describe } from 'vitest'
import { loroEngine } from '@dovetail-ts/crdt-loro'
import { kindsSuite } from './kinds.ts'
import { pollSuite } from './poll.ts'
import { recordsSuite } from './records.ts'

describe('Loro', () => {
  recordsSuite(() => loroEngine())
  kindsSuite(() => loroEngine())
  pollSuite(() => loroEngine())
})
