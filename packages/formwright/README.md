# @inlay-ts/formwright

Co-edited form answers for Formwright (`@ember-formwright/ember`), on Inlay (FR-9 of the PRD).
Each field is its own key of the map `answers`, so two people who edit two fields at the same
time keep both values.

```ts
import { get, set } from '@ember/object'
import { focusField, formAnswers } from '@inlay-ts/formwright'

const form = formAnswers(handle.map('answers'), { read: get, write: set })
```

```hbs
<Form @model={{form.answers}} @adapter={{form.adapter}} as |f|>
  <f.Field @for='title' @label='Title' />
</Form>
```

- `answers` is a plain object whose keys are field ids. Give it to `@model`.
- `adapter` is a Formwright `ModelAdapter`. Give it to `@adapter`. Each local write goes to its
  key of the map. A value that is not JSON throws a `TypeError`.
- A remote change goes into `answers` with `write`, and the adapter reads with `read`. In Ember,
  give `get` and `set` of `@ember/object`, so that the form renders the change.
- The answers are flat in 0.1: each field has its own key, with no `.` in the key. A nested
  form (`<f.Form @model={{form.answers.address}}>`) throws an error.
- The document is the source of truth. The adapter has a `rollback` that writes nothing, so
  Reset and the destroy of a dirty form clear only the local state of the form (its errors and
  dirty marks). They do not revert the answers of other people.
- `stop()` stops the copy of remote changes.
- `focusField(awareness, 'title')` writes the field that the person edits to presence, and
  `focusField(awareness, null)` removes it. `<PresenceRing @target='title'>` of `@inlay-ts/ember`
  shows the name of each other person on that field.

The binding types the adapter structurally, so the package has no runtime dependency on
Formwright.

MIT licence.
