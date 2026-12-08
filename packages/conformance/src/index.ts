// @inlay-ts/conformance: the sync helpers of the record convergence suite. They use only the
// public sync methods of a Dovetail `DocHandle`, so they work on each engine.
import type { JsonObject } from '@inlay-ts/core'

/** The origin of the updates that `pipe` and `sync` apply. */
export const REMOTE = 'remote'

/** The sync methods of a Dovetail `DocHandle`. */
export interface SyncHandle {
  applyUpdate(update: Uint8Array, origin?: unknown): void
  encodeStateVector(): Uint8Array
  encodeUpdate(stateVector?: Uint8Array): Uint8Array
  onUpdate(listener: (update: Uint8Array, origin: unknown) => void): () => void
}

/** Sends each local update of `a` to `b`, and back. Returns a function that stops it. */
export function pipe(a: SyncHandle, b: SyncHandle): () => void {
  const stopA = a.onUpdate((update, origin) => {
    if (origin !== REMOTE) b.applyUpdate(update, REMOTE)
  })
  const stopB = b.onUpdate((update, origin) => {
    if (origin !== REMOTE) a.applyUpdate(update, REMOTE)
  })
  return () => {
    stopA()
    stopB()
  }
}

/** The two steps of the protocol sync, in both directions: each peer gets what it does not have. */
export function sync(a: SyncHandle, b: SyncHandle): void {
  for (const [from, to] of [
    [a, b],
    [b, a],
  ] as const) {
    to.applyUpdate(from.encodeUpdate(to.encodeStateVector()), REMOTE)
  }
}

/** The parts of a Dovetail `DocAwareness` that `pipeAwareness` uses. */
export interface PipeAwareness {
  readonly clientId: string
  getLocalState(): JsonObject | null
  applyRemoteState(clientId: string, state: JsonObject | null): void
  onChange(listener: (change: { local: boolean }) => void): () => void
}

/**
 * Sends the local state of each awareness to the other, now and at each local change, as a room
 * does. Returns a function that stops it and removes each state from the other awareness.
 */
export function pipeAwareness(a: PipeAwareness, b: PipeAwareness): () => void {
  const send = (from: PipeAwareness, to: PipeAwareness) =>
    to.applyRemoteState(from.clientId, from.getLocalState())
  send(a, b)
  send(b, a)
  const stops = [
    a.onChange(change => change.local && send(a, b)),
    b.onChange(change => change.local && send(b, a)),
  ]
  return () => {
    stops.forEach(stop => stop())
    b.applyRemoteState(a.clientId, null)
    a.applyRemoteState(b.clientId, null)
  }
}
