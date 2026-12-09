import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { capabilities, setModifierManager } from '@ember/modifier'
import { Alert } from '@ember-joinery/ember'

type Attach = (element: HTMLElement) => (() => void) | undefined

/** The state of one `attach` modifier: the function that stops what `attach` made. */
interface AttachState {
  stop?: (() => void) | undefined
}

/** Gives the element to the function of the modifier, and keeps the stop function that it gives. */
const attachTo = (element: HTMLElement, mount: Attach) => mount(element)

/**
 * Calls the function of its argument with the element one time, and the function that it gives
 * when the element goes. The package has no `ember-modifier`, so it uses the manager API of Ember.
 * The definition is a plain function, so Glint types the modifier from its signature.
 */
const attach = setModifierManager(
  () => ({
    capabilities: capabilities('3.22'),
    createModifier: (
      definition: typeof attachTo,
    ): AttachState & { definition: typeof attachTo } => ({
      definition,
    }),
    installModifier(
      state: AttachState & { definition: typeof attachTo },
      element: HTMLElement,
      args: { positional: [Attach] },
    ) {
      state.stop = state.definition(element, args.positional[0])
    },
    updateModifier() {},
    destroyModifier(state: AttachState) {
      state.stop?.()
    },
  }),
  attachTo,
)

export interface CodeSignature {
  Args: {
    /** The accessible name of the editor, for example the name of the file. */
    label: string
    /**
     * Makes the editor in an element and gives the function that stops it: `mountCode(handle)` of
     * `@inlay-ts/codemirror`. When it throws (for example a `CapabilityError` on Loro or
     * Automerge), the component shows the message.
     */
    mount: (element: HTMLElement, label: string) => () => void
  }
  Element: HTMLElement
}

/**
 * A co-edited code editor (FR-4). The editor comes from `@mount`, so this package does not load
 * CodeMirror. The state is `ready`, or `error` when the engine cannot edit code.
 */
export default class Code extends Component<CodeSignature> {
  @tracked error = ''

  get state(): string {
    return this.error ? 'error' : 'ready'
  }

  mount = (element: HTMLElement): (() => void) | undefined => {
    try {
      return this.args.mount(element, this.args.label)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      // A modifier runs after the render, so the message shows in the next render.
      void Promise.resolve().then(() => (this.error = message))
      return undefined
    }
  }

  <template>
    <section data-test-inlay-code data-state={{this.state}} ...attributes>
      {{#if this.error}}
        <Alert @variant='destructive' data-test-inlay-code-error as |a|>
          <a.Title>This document cannot edit code</a.Title>
          <a.Description>{{this.error}}</a.Description>
        </Alert>
      {{/if}}
      <div
        data-test-inlay-code-editor
        style='border: 1px solid var(--border); border-radius: var(--radius); min-height: 6rem'
        {{attach this.mount}}
      ></div>
    </section>
  </template>
}
