import { describe } from 'vitest'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { recordsSuite } from './records.ts'

describe('Yjs', () => recordsSuite(() => yjsEngine()))
