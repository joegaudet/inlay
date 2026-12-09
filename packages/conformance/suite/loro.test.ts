import { describe } from 'vitest'
import { loroEngine } from '@dovetail-ts/crdt-loro'
import { recordsSuite } from './records.ts'

describe('Loro', () => recordsSuite(() => loroEngine()))
