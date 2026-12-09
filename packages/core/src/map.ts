// The map that Inlay writes. Its shape is the shape of the Dovetail `SharedMap`, so a Dovetail
// map is a `RecordMap` with no import: `@inlay-ts/core` has no runtime dependency (ADR 0001).

/** A JSON value. */
export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }

/** A JSON object. */
export type JsonObject = { [key: string]: JsonValue }

/** A map of JSON values in a document. Each key merges on its own (the last write wins). */
export interface RecordMap {
  get(key: string): JsonValue | undefined
  set(key: string, value: JsonValue, origin?: unknown): void
  delete(key: string, origin?: unknown): void
  entries(): [string, JsonValue][]
  /** Calls `listener` with the changed keys, for local and merged changes. */
  onChange(listener: (keys: string[], origin: unknown) => void): () => void
}
