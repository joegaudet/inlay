// A deck of three slides. Ben shows the second slide, and the chart shows the follow statechart.
import { Slides, FollowMachine } from '@inlay-ts/ember'
import { MemoryAwareness, MemoryMap, records } from '@inlay-ts/core'
import { SwitchyardDebug } from '@switchyard-ts/ember/debug'
import Surface from './surface.gts'

const slides = records(new MemoryMap())
slides.put({ id: 'intro', title: 'Intro' })
slides.put({ id: 'plan', title: 'Plan' })
slides.put({ id: 'ship', title: 'Ship' })

const awareness = new MemoryAwareness({ id: 'ana', name: 'Ana', color: '#1d4ed8' })
awareness.peer('ben', {
  user: { id: 'ben', name: 'Ben', color: '#b91c1c' },
  view: { slide: 'plan' },
})

const follow = new FollowMachine()

export const story = { name: 'Inlay/Slides/Follow' }

export const template = <template>
  <Surface @title='Ben shows the slide Plan. Click "Follow Ben" to follow his slide.'>
    <Slides
      @slides={{slides}}
      @label="Deck"
      @awareness={{awareness}}
      @follow={{follow}}
      as |slide field title|
    >
      <p>The body of {{title}} is the Tiptap field {{field}}.</p>
    </Slides>
    <SwitchyardDebug @machine={{follow}} />
  </Surface>
</template>
