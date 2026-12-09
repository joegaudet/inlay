// A map and an awareness in memory, with no CRDT engine: for tests, stories, guide samples and
// documents that only one client edits. They have the shape of the Dovetail `SharedMap` and
// `DocAwareness` that Inlay uses.
import type { JsonObject, JsonValue, RecordMap } from './map'
import type { PeerUser, PresenceAwareness } from './presence'

const copy = <T extends JsonValue>(value: T): T => structuredClone(value)

/** A `RecordMap` in memory. Each write tells the listeners at once. */
export class MemoryMap implements RecordMap {
  readonly #values = new Map<string, JsonValue>()
  readonly #listeners = new Set<(keys: string[], origin: unknown) => void>()

  constructor(values: Record<string, JsonValue> = {}) {
    for (const [key, value] of Object.entries(values)) this.#values.set(key, copy(value))
  }

  get(key: string): JsonValue | undefined {
    const value = this.#values.get(key)
    return value === undefined ? undefined : copy(value)
  }

  set(key: string, value: JsonValue, origin?: unknown): void {
    this.#values.set(key, copy(value))
    this.#emit([key], origin)
  }

  delete(key: string, origin?: unknown): void {
    this.#values.delete(key)
    this.#emit([key], origin)
  }

  entries(): [string, JsonValue][] {
    return [...this.#values].map(([key, value]) => [key, copy(value)])
  }

  onChange(listener: (keys: string[], origin: unknown) => void): () => void {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  #emit(keys: string[], origin: unknown): void {
    for (const listener of [...this.#listeners]) listener(keys, origin)
  }
}

/**
 * A `PresenceAwareness` in memory: the local client `local`, and the remote clients that `peer`
 * adds. Each change tells the listeners at once.
 */
export class MemoryAwareness implements PresenceAwareness {
  readonly clientId = 'local'
  readonly #states = new Map<string, JsonObject>()
  readonly #listeners = new Set<(change: unknown) => void>()

  constructor(user: PeerUser) {
    this.#states.set(this.clientId, { user: { ...user } })
  }

  setLocalStateField(field: string, value: JsonValue): void {
    const state = this.#states.get(this.clientId) ?? {}
    this.#states.set(this.clientId, { ...state, [field]: copy(value) })
    this.#emit()
  }

  getStates(): Map<string, JsonObject> {
    return new Map([...this.#states].map(([id, state]) => [id, copy(state)]))
  }

  onChange(listener: (change: unknown) => void): () => void {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  /** Adds or changes the state of the remote client `clientId`. */
  peer(clientId: string, state: JsonObject): void {
    this.#states.set(clientId, copy(state))
    this.#emit()
  }

  /** Removes the remote client `clientId`, as when the person closes the tab. */
  leave(clientId: string): void {
    this.#states.delete(clientId)
    this.#emit()
  }

  #emit(): void {
    for (const listener of [...this.#listeners]) listener({})
  }
}
