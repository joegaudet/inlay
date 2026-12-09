import { Harness, label, role } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/**
 * A Formwright form (`<Form>` of `@ember-formwright/ember`) on Inlay answers. Give the form an
 * `aria-label`, and use `FormHarness.at(env, role('form', { name }))` when a page has two forms.
 */
@Harness({ host: role('form') })
export class FormHarness extends InlayHarness {
  /** The value of the field with the label `name`. */
  async value(name: string): Promise<string> {
    return this.elementBy(label(name)).inputValue()
  }

  /** Types `value` in the field with the label `name`, in place of its value. */
  async fill(name: string, value: string): Promise<void> {
    await this.elementBy(label(name)).fill(value)
  }
}
