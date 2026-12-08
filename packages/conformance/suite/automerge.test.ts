import { describe } from 'vitest'
import { automergeEngine } from '@dovetail-ts/crdt-automerge'
import { recordsSuite } from './records.ts'

describe('Automerge', () => recordsSuite(() => automergeEngine()))
