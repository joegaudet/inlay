// Follow mode (FR-11, ADR 0002): one Switchyard statechart that each kind with follow uses. It is
// local state of one client, so it is not in the document.
import { Machine, State, transition } from '@switchyard-ts/core'
import type { JsonValue } from '@inlay-ts/core'

/** The states of follow mode. */
export class FollowState extends State {
  declare private readonly brand: never
  static Idle = FollowState.of('idle')
  static Following = FollowState.of('following')
}

const S = FollowState

/**
 * Follow copies the view of one person until the user moves (pans, zooms or changes slide), the
 * person leaves, or the user stops. The kind gives each view of the person with `view`, and reads
 * `lastView`. The statechart does not write the view of the local user.
 */
export class FollowMachine extends Machine<FollowState> {
  /** The id of the person to follow, or null when idle. */
  person: string | null = null
  /** The last view of the person, or null. */
  lastView: JsonValue | null = null

  @transition({ from: [S.Idle, S.Following], to: S.Following })
  follow(person: string): void {
    this.person = person
    this.lastView = null
  }

  @transition({ from: S.Following, to: S.Following })
  view(value: JsonValue): void {
    this.lastView = value
  }

  /** The user pans, zooms or changes slide. */
  @transition({ from: S.Following, to: S.Idle })
  moved(): void {
    this.#stop()
  }

  /** The person is no longer in the awareness. */
  @transition({ from: S.Following, to: S.Idle })
  left(): void {
    this.#stop()
  }

  /** The user stops follow. */
  @transition({ from: S.Following, to: S.Idle })
  unfollow(): void {
    this.#stop()
  }

  #stop(): void {
    this.person = null
    this.lastView = null
  }
}
