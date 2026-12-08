import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { registerDestructor } from '@ember/destroyable'
import type Owner from '@ember/owner'
import { htmlSafe } from '@ember/template'
import { Badge } from '@ember-joinery/ember'
import { selections } from '@inlay-ts/core'
import type { Peer, PresenceAwareness, Selection } from '@inlay-ts/core'

export interface PresenceRingSignature {
  Args: {
    /** The awareness of the document: `handle.awareness` of a Dovetail document. */
    awareness: PresenceAwareness
    /** The id of the record or the field that the ring is around. */
    target: string
    /** The kind of the records (for example `outline`). With it, a selection of records must be of this kind. */
    kind?: string
  }
  Blocks: { default: [] }
  Element: HTMLDivElement
}

const selects = (selection: Selection, target: string, kind: string | undefined): boolean =>
  'field' in selection
    ? selection.field === target
    : (kind === undefined || selection.kind === kind) && selection.ids.includes(target)

/**
 * A ring around its content, with the name of each other person who selects `@target` (FR-14).
 * The ring has the color of the first person. A person with two tabs shows one time. The names
 * go when the awareness of the person goes.
 */
export default class PresenceRing extends Component<PresenceRingSignature> {
  /** Changes at each change of the awareness, so the getters read it again. */
  @tracked private changes = 0

  constructor(owner: Owner, args: PresenceRingSignature['Args']) {
    super(owner, args)
    registerDestructor(
      this,
      args.awareness.onChange(() => this.changes++),
    )
  }

  get people(): Peer<Selection>[] {
    void this.changes
    const seen = new Set<string>()
    return selections(this.args.awareness).filter(peer => {
      if (!selects(peer.value, this.args.target, this.args.kind) || seen.has(peer.user.id))
        return false
      seen.add(peer.user.id)
      return true
    })
  }

  /** The color is a hex color (`selections` checks it), so it is safe in a style. */
  get ring() {
    const first = this.people[0]
    return htmlSafe(
      first ? `box-shadow: 0 0 0 2px ${first.user.color}; border-radius: var(--radius)` : '',
    )
  }

  <template>
    <div
      data-test-inlay-presence-ring
      data-state={{if this.people.length 'selected' 'idle'}}
      style={{this.ring}}
      ...attributes
    >
      {{yield}}
      {{#each this.people key='clientId' as |peer|}}
        <Badge @variant='outline' data-test-inlay-presence-name>{{peer.user.name}}</Badge>
      {{/each}}
    </div>
  </template>
}
