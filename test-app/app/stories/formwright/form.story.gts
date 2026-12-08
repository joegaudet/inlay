// Two Formwright forms on one form document: Ana and Ben each have a Yjs document, and the two
// documents send each update to the other, as a room does. Each field is its own key, so two
// people who edit two fields keep both values (FR-9).
import { get, set } from '@ember/object'
import { Form } from '@ember-formwright/ember'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { pipe, sync } from '@inlay-ts/conformance'
import { createDoc, openDoc } from '@inlay-ts/core'
import { formAnswers } from '@inlay-ts/formwright'
import Surface from '../ember/surface.gts'

const engine = yjsEngine()
const ana = engine.create()
const ben = engine.create()
createDoc(ana, 'form')
openDoc(ana, 'form').set('title', 'Team lunch')
sync(ana, ben)
pipe(ana, ben)
const anaForm = formAnswers(openDoc(ana, 'form'), { read: get, write: set })
const benForm = formAnswers(openDoc(ben, 'form'), { read: get, write: set })

export const story = { name: 'Inlay/Form/Two forms' }

export const template = <template>
  <Surface @title="Type in one form: the answer shows in the other.">
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem">
      <Form @model={{anaForm.answers}} @adapter={{anaForm.adapter}} aria-label="Form of Ana" as |f|>
        <f.Field @for="title" @label="Title" />
        <f.Field @for="place" @label="Place" />
      </Form>
      <Form @model={{benForm.answers}} @adapter={{benForm.adapter}} aria-label="Form of Ben" as |f|>
        <f.Field @for="title" @label="Title" />
        <f.Field @for="place" @label="Place" />
      </Form>
    </div>
  </Surface>
</template>
