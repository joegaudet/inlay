// A presence ring on an outline item that Ben selects, and one on an item that nobody selects.
import { PresenceRing } from '@inlay-ts/ember'
import { MemoryAwareness } from '@inlay-ts/core'
import Surface from './surface.gts'

const awareness = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
awareness.peer('ben', {
  user: { id: 'ben', name: 'Ben', color: '#b91c1c' },
  selection: { kind: 'outline', ids: ['plan'] },
})

export const story = { name: 'Inlay/PresenceRing/Selected' }

export const template = <template>
  <Surface @title="Ben selects the first item. Nobody selects the second item.">
    <PresenceRing @awareness={{awareness}} @target="plan" style="padding: 0.5rem">
      Plan the release
    </PresenceRing>
    <PresenceRing @awareness={{awareness}} @target="build" style="padding: 0.5rem">
      Build the board
    </PresenceRing>
  </Surface>
</template>
