// Polls (FR-8, DEC-2). A vote is the key of the user id in the map `votes:<poll>`, so each user
// has one vote, also after two offline writes. The tally counts the keys on read. A closed poll
// refuses new votes in the client only: a poll is not a secure ballot.
import type { JsonObject, JsonValue, RecordMap } from './map'

/** One option of a poll. */
export interface PollOption {
  id: string
  label: string
}

/** The definition of a poll, in the map `poll:<id>`. */
export interface PollState {
  question: string
  options: PollOption[]
  closed: boolean
}

/** The parts of a Dovetail `DocHandle` that a poll uses. */
export interface PollHandle {
  map(name: string): RecordMap
}

function readOptions(value: JsonValue | undefined): PollOption[] {
  if (!Array.isArray(value)) return []
  return value.flatMap(option => {
    if (typeof option !== 'object' || option === null || Array.isArray(option)) return []
    const { id, label } = option
    return typeof id === 'string' && typeof label === 'string' ? [{ id, label }] : []
  })
}

/** One poll of a document: its question and options in `poll:<id>`, its votes in `votes:<id>`. */
export class Poll {
  readonly definition: RecordMap
  readonly votes: RecordMap

  constructor(
    handle: PollHandle,
    readonly id = 'poll',
  ) {
    this.definition = handle.map(`poll:${id}`)
    this.votes = handle.map(`votes:${id}`)
  }

  /** Writes the question and the options, and opens the poll. */
  setup(question: string, options: PollOption[], origin?: unknown): void {
    const ids = new Set(options.map(option => option.id))
    if (ids.size !== options.length) throw new Error('Each option of a poll needs its own id.')
    this.definition.set('question', question, origin)
    this.definition.set(
      'options',
      options.map(({ id, label }): JsonObject => ({ id, label })),
      origin,
    )
    this.definition.set('closed', false, origin)
  }

  /** The question, the options and the state of the poll now. */
  state(): PollState {
    const question = this.definition.get('question')
    return {
      question: typeof question === 'string' ? question : '',
      options: readOptions(this.definition.get('options')),
      closed: this.definition.get('closed') === true,
    }
  }

  /** Sets the vote of `user` to `option`. Throws when the poll is closed or has no such option. */
  vote(user: string, option: string, origin?: unknown): void {
    const { options, closed } = this.state()
    if (closed) throw new Error('The poll is closed.')
    if (!options.some(known => known.id === option)) {
      throw new Error(`The poll has no option "${option}".`)
    }
    this.votes.set(user, option, origin)
  }

  /** Removes the vote of `user`. Throws when the poll is closed. */
  unvote(user: string, origin?: unknown): void {
    if (this.state().closed) throw new Error('The poll is closed.')
    this.votes.delete(user, origin)
  }

  /** The option of the vote of `user`, or null. */
  voteOf(user: string): string | null {
    const option = this.votes.get(user)
    return typeof option === 'string' ? option : null
  }

  /** The number of votes for each option. A vote for an option that is not there is not counted. */
  tally(): Record<string, number> {
    const counts: Record<string, number> = {}
    for (const option of this.state().options) counts[option.id] = 0
    for (const [, option] of this.votes.entries()) {
      if (typeof option === 'string' && option in counts) counts[option]! += 1
    }
    return counts
  }

  /** Closes the poll: the client refuses new votes. */
  close(origin?: unknown): void {
    this.definition.set('closed', true, origin)
  }

  /** Opens the poll again. */
  open(origin?: unknown): void {
    this.definition.set('closed', false, origin)
  }

  /** Calls `listener` at each change of the poll or its votes, local or merged. */
  onChange(listener: () => void): () => void {
    const stops = [this.definition.onChange(listener), this.votes.onChange(listener)]
    return () => stops.forEach(stop => stop())
  }
}
