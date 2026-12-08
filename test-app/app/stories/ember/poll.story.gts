// A poll with two options. Ben and Chi voted for Tuesday.
import { Poll as PollView } from '@inlay-ts/ember'
import { MemoryMap, Poll } from '@inlay-ts/core'
import type { RecordMap } from '@inlay-ts/core'
import Surface from './surface.gts'

const maps = new Map<string, RecordMap>()
const poll = new Poll({
  map: name => {
    const map = maps.get(name) ?? new MemoryMap()
    maps.set(name, map)
    return map
  },
})
poll.setup('Which day for lunch?', [
  { id: 'tue', label: 'Tuesday' },
  { id: 'thu', label: 'Thursday' },
])
poll.vote('ben', 'tue')
poll.vote('chi', 'tue')

export const story = { name: 'Inlay/Poll/Open' }

export const template = <template>
  <Surface @title="An open poll. Ben and Chi voted for Tuesday. Ana did not vote.">
    <PollView @poll={{poll}} @user="ana" />
  </Surface>
</template>
