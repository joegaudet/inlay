// An outline with a closed item and an open item, and Ben, who selects an item.
import { Outline } from '@inlay-ts/ember'
import { MemoryAwareness, MemoryMap, records } from '@inlay-ts/core'
import Surface from './surface.gts'

const items = records(new MemoryMap())
items.put({ id: 'plan', title: 'Plan the release' })
items.put({ id: 'prd', title: 'Write the PRD' }, { parent: 'plan' })
items.put({ id: 'adr', title: 'Write the ADR' }, { parent: 'plan' })
items.put({ id: 'build', title: 'Build the outline' })
items.put({ id: 'tests', title: 'Write the tests' }, { parent: 'build' })
items.put({ id: 'ship', title: 'Ship it' })

const awareness = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
awareness.peer('ben', {
  user: { id: 'ben', name: 'Ben', color: '#b91c1c' },
  selection: { kind: 'outline', ids: ['adr'] },
})

export const story = { name: 'Inlay/Outline/With presence' }

export const template = <template>
  <Surface
    @title="Press Tab to indent, Shift+Tab to outdent, and Alt+ArrowUp or Alt+ArrowDown to move."
  >
    <Outline @records={{items}} @label="Release plan" @awareness={{awareness}} />
  </Surface>
</template>
