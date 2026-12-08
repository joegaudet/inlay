// Two maps on one map document: Ana and Ben each have a Yjs document, and the two documents send
// each update and each awareness state to the other, as a room does. Each drawn feature is one
// record (FR-10), and each person can follow the camera of the other (FR-11).
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { registerDestructor } from '@ember/destroyable'
import { fn } from '@ember/helper'
import { on } from '@ember/modifier'
import type Owner from '@ember/owner'
import { Button } from '@ember-joinery/ember'
import { yjsEngine } from '@dovetail-ts/crdt-yjs'
import { MeridianMap } from '@meridian-ts/ember'
import { Draw } from '@meridian-ts/draw'
import type { StyleSpecification } from 'maplibre-gl'
import { createDoc, openDoc } from '@inlay-ts/core'
import type { PresenceAwareness, Records } from '@inlay-ts/core'
import { pipe, pipeAwareness, sync } from '@inlay-ts/conformance'
import { MapFollow } from '@inlay-ts/ember'
import { drawSync } from '@inlay-ts/meridian'
import type { DrawSync, StoredFeature } from '@inlay-ts/meridian'
import Surface from '../ember/surface.gts'

/** A style with only a background, so the story loads nothing from the network. */
const STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'land', type: 'background', paint: { 'background-color': '#dbe4ea' } }],
}

const MODES = ['select', 'point', 'linestring', 'polygon']

const engine = yjsEngine()
const ana = engine.create()
const ben = engine.create()
createDoc(ana, 'map')
sync(ana, ben)
pipe(ana, ben)
const anaFeatures = openDoc(ana, 'map')
const benFeatures = openDoc(ben, 'map')
pipeAwareness(ana.awareness, ben.awareness)
ana.awareness.setLocalStateField('user', { id: 'ana', name: 'Ana', color: '#1d4ed8' })
ben.awareness.setLocalStateField('user', { id: 'ben', name: 'Ben', color: '#b91c1c' })
const camera = { lng: -123.14, lat: 49.3, zoom: 12, bearing: 0, pitch: 0 }

interface MapPaneSignature {
  Args: { label: string; features: Records; awareness: PresenceAwareness }
}

/** One map of a person: the draw modes, the map with Draw, and follow. */
class MapPane extends Component<MapPaneSignature> {
  @tracked features: StoredFeature[]
  @tracked mode = 'select'
  readonly sync: DrawSync

  constructor(owner: Owner, args: MapPaneSignature['Args']) {
    super(owner, args)
    this.sync = drawSync(args.features)
    this.features = this.sync.features()
    const stop = this.sync.subscribe(() => (this.features = this.sync.features()))
    registerDestructor(this, stop)
  }

  /** A different accessible name for each map canvas. */
  get options() {
    return { locale: { 'Map.Title': `Map of ${this.args.label}` } }
  }

  choose = (mode: string) => (this.mode = mode)
  isMode = (mode: string) => mode === this.mode

  <template>
    <section aria-label={{@label}} style="display: grid; gap: 0.5rem">
      <div role="toolbar" aria-label="Draw mode" style="display: flex; gap: 0.25rem">
        {{#each MODES as |mode|}}
          <Button
            @size="sm"
            @variant={{if (this.isMode mode) "default" "outline"}}
            aria-pressed={{if (this.isMode mode) "true" "false"}}
            {{on "click" (fn this.choose mode)}}
          >{{mode}}</Button>
        {{/each}}
      </div>
      <MapFollow @awareness={{@awareness}} @camera={{camera}} as |follow|>
        <MeridianMap
          style="height: 320px"
          @mapStyle={{STYLE}}
          @options={{this.options}}
          @viewState={{follow.camera}}
          @onMove={{follow.onMove}}
          as |map|
        >
          <Draw
            @map={{map}}
            @mode={{this.mode}}
            @features={{this.features}}
            @onChange={{this.sync.onChange}}
          />
        </MeridianMap>
      </MapFollow>
    </section>
  </template>
}

export const story = { name: 'Inlay/Map/Two maps' }

export const template = <template>
  <Surface
    @title="Draw on one map: the feature shows on the other. Follow a person to see their camera."
  >
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem">
      <MapPane @label="Ana" @features={{anaFeatures}} @awareness={{ana.awareness}} />
      <MapPane @label="Ben" @features={{benFeatures}} @awareness={{ben.awareness}} />
    </div>
  </Surface>
</template>
