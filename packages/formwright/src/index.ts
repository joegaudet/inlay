// @inlay-ts/formwright: co-edited form answers for Formwright (FR-9). Each field is its own key of
// the map `answers`, so two people who edit two fields at the same time keep both values. The
// binding types the adapter of `@ember-formwright/ember` structurally, so it has no runtime
// dependency on Formwright.
import { setSelection } from '@inlay-ts/core'
import type { JsonValue, PresenceAwareness, RecordMap } from '@inlay-ts/core'

/** The answers of a form: a plain object whose keys are field ids. */
export type Answers = Record<string, unknown>

/** The `ModelAdapter` of `@ember-formwright/ember`: how a form reads and writes its model. */
export interface AnswersAdapter {
  get(model: Answers, path: string): unknown
  set(model: Answers, path: string, value: unknown): void
}

export interface FormAnswersOptions {
  /** The origin of each local write, for example the undo scope of the person. */
  origin?: unknown
  /**
   * Writes one value into the object. In Ember, give `set` of `@ember/object`, so that a remote
   * change renders again. The default is a plain assignment.
   */
  write?: (answers: Answers, key: string, value: unknown) => void
}

export interface FormAnswers {
  /** The `@model` of the form. */
  answers: Answers
  /** The `@adapter` of the form. */
  adapter: AnswersAdapter
  /** Stops the copy of remote changes into `answers`. */
  stop(): void
}

function isJson(value: unknown): value is JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value)
  if (Array.isArray(value)) return value.every(isJson)
  if (typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return false
  return Object.values(value).every(isJson)
}

/**
 * The answers of the form in `map` (the map `answers` of a form document), with an adapter for
 * `<Form @model={{answers}} @adapter={{adapter}}>`. A local write goes to its key of the map. A
 * remote change goes into `answers` with `write`. A value that is not JSON throws a `TypeError`.
 */
export function formAnswers(map: RecordMap, options: FormAnswersOptions = {}): FormAnswers {
  const { origin, write = (answers, key, value) => (answers[key] = value) } = options
  const answers: Answers = Object.fromEntries(map.entries())
  const adapter: AnswersAdapter = {
    get: (model, path) => model[path],
    set(model, path, value) {
      if (value !== undefined && !isJson(value)) {
        throw new TypeError(`The value of the field "${path}" is not JSON.`)
      }
      write(model, path, value)
      if (value === undefined) map.delete(path, origin)
      else map.set(path, value, origin)
    },
  }
  const stop = map.onChange((keys, from) => {
    if (from === origin && origin !== undefined) return
    for (const key of keys) {
      const value = map.get(key)
      if (answers[key] !== value) write(answers, key, value)
    }
  })
  return { answers, adapter, stop }
}

/** Writes the field that the local person edits to presence. null removes it (FR-9). */
export function focusField(awareness: PresenceAwareness, field: string | null): void {
  setSelection(awareness, field === null ? null : { field })
}
