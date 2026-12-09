// @inlay-ts/conformance: the sync helpers of the record convergence suite. They use only the
// public sync methods of a Dovetail `DocHandle`, so they work on each engine.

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
