// The demos of the board, the whiteboard, the map and the slides (work item I14). Each pane keeps
// the state that its component needs, as the stories of `test-app` do.
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { registerDestructor } from '@ember/destroyable'
import { fn } from '@ember/helper'
import { on } from '@ember/modifier'
import type Owner from '@ember/owner'
import { Button } from '@ember-joinery/ember'
import { LatticeBoard } from '@ember-lattice/ember'
import { MeridianMap } from '@meridian-ts/ember'
import { Draw } from '@meridian-ts/draw'
import { Flow } from '@spline-ts/ember'
import type { StyleSpecification } from 'maplibre-gl'
import type { DocHandle } from '@dovetail-ts/crdt'
import { createDoc, openDoc } from '@inlay-ts/core'
import { FollowMachine, MapFollow, Slides } from '@inlay-ts/ember'
import { board } from '@inlay-ts/lattice'
import type { Board, Card } from '@inlay-ts/lattice'
import { drawSync } from '@inlay-ts/meridian'
import type { DrawSync, StoredFeature } from '@inlay-ts/meridian'
import { applyEdgeChanges, applyNodeChanges, splineSync } from '@inlay-ts/spline'
import type { EdgeChange, FlowEdge, FlowNode, NodeChange, SplineSync } from '@inlay-ts/spline'
import DemoRoom from './room.gts'
// The layout of the board. An app loads the styles of `@ember-lattice/theme`.
import './lattice-board.css'

interface PaneSignature {
  Args: { handle: DocHandle; label: string }
}

const LANES = ['todo', 'doing', 'done']
const LABELS: Record<string, string> = { todo: 'To do', doing: 'Doing', done: 'Done' }
const laneLabel = (lane: string) => LABELS[lane] ?? lane
const statusOf = (card: Card) => String(card['status'])
const titleOf = (card: Card) => String(card['title'])

function seedBoard(handle: DocHandle): void {
  createDoc(handle, 'board')
  const cards = board(openDoc(handle, 'board'), { lane: 'status' })
  cards.add({ id: 'c1', title: 'Write the PRD', status: 'done' })
  cards.add({ id: 'c2', title: 'Build the relay', status: 'doing' })
  cards.add({ id: 'c3', title: 'Ship the demos', status: 'todo' })
}

class BoardPane extends Component<PaneSignature> {
  readonly cards: Board
  @tracked items: Card[]

  constructor(owner: Owner, args: PaneSignature['Args']) {
    super(owner, args)
    this.cards = board(openDoc(args.handle, 'board'), { lane: 'status' })
    this.items = this.cards.items()
    registerDestructor(
      this,
      this.cards.onChange(() => (this.items = this.cards.items())),
    )
  }

  <template>
    <div class='demo-pane-board'>
      <LatticeBoard
        @items={{this.items}}
        @label={{@label}}
        @lanes={{LANES}}
        @laneOf={{statusOf}}
        @laneLabel={{laneLabel}}
        @onMove={{this.cards.move}}
        as |card|
      >
        {{titleOf card}}
      </LatticeBoard>
    </div>
  </template>
}

export const BoardDemo = <template>
  <DemoRoom @kind='board' @seed={{seedBoard}} as |handle name|>
    <BoardPane @handle={{handle}} @label='Board of {{name}}' />
  </DemoRoom>
</template>

/** The board demo with no room controls: the live demo of the landing page (`guide/#hero`). */
export const HeroBoardDemo = <template>
  <DemoRoom @kind='board' @seed={{seedBoard}} @inPageOnly={{true}} as |handle name|>
    <BoardPane @handle={{handle}} @label='Board of {{name}}' />
  </DemoRoom>
</template>

function seedWhiteboard(handle: DocHandle): void {
  createDoc(handle, 'whiteboard')
  const records = openDoc(handle, 'whiteboard')
  records.put({ id: 'n1', element: 'node', position: { x: 20, y: 40 }, data: { label: 'Idea' } })
  records.put({ id: 'n2', element: 'node', position: { x: 220, y: 40 }, data: { label: 'Plan' } })
  records.put({ id: 'e1', element: 'edge', source: 'n1', target: 'n2' })
}

class WhiteboardPane extends Component<PaneSignature> {
  readonly sync: SplineSync
  @tracked nodes: FlowNode[]
  @tracked edges: FlowEdge[]

  constructor(owner: Owner, args: PaneSignature['Args']) {
    super(owner, args)
    this.sync = splineSync(openDoc(args.handle, 'whiteboard'))
    this.nodes = this.sync.nodes()
    this.edges = this.sync.edges()
    registerDestructor(
      this,
      this.sync.subscribe(changes => {
        this.nodes = applyNodeChanges(this.nodes, changes.nodes)
        this.edges = applyEdgeChanges(this.edges, changes.edges)
      }),
    )
  }

  onNodesChange = (changes: NodeChange[]) => {
    this.nodes = applyNodeChanges(this.nodes, changes)
    this.sync.onNodesChange(changes)
  }

  onEdgesChange = (changes: EdgeChange[]) => {
    this.edges = applyEdgeChanges(this.edges, changes)
    this.sync.onEdgesChange(changes)
  }

  <template>
    <div class='demo-pane-whiteboard'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @ariaLabel={{@label}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
      />
    </div>
  </template>
}

export const WhiteboardDemo = <template>
  <DemoRoom @kind='whiteboard' @seed={{seedWhiteboard}} as |handle name|>
    <WhiteboardPane @handle={{handle}} @label='Whiteboard of {{name}}' />
  </DemoRoom>
</template>

/**
 * A style with only a clear background, so the demo loads no map tiles. The colour of the land is
 * the background of the canvas element (demo.css), in the tokens of Joinery.
 */
const STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'land', type: 'background', paint: { 'background-color': 'rgba(0, 0, 0, 0)' } }],
}
const MODES = ['select', 'point', 'linestring', 'polygon']
const CAMERA = { lng: -123.14, lat: 49.3, zoom: 12, bearing: 0, pitch: 0 }

const seedMap = (handle: DocHandle) => createDoc(handle, 'map')

class MapPane extends Component<PaneSignature> {
  @tracked features: StoredFeature[]
  @tracked mode = 'select'
  readonly sync: DrawSync

  constructor(owner: Owner, args: PaneSignature['Args']) {
    super(owner, args)
    this.sync = drawSync(openDoc(args.handle, 'map'))
    this.features = this.sync.features()
    registerDestructor(
      this,
      this.sync.subscribe(() => (this.features = this.sync.features())),
    )
  }

  /** A different accessible name for each map canvas. */
  get options() {
    return { locale: { 'Map.Title': `The canvas of the ${this.args.label}` } }
  }

  choose = (mode: string) => (this.mode = mode)
  isMode = (mode: string) => mode === this.mode

  <template>
    <section aria-label={{@label}} class='demo-pane-map'>
      <div role='toolbar' aria-label='Draw mode of {{@label}}' class='demo-pane-tools'>
        {{#each MODES as |mode|}}
          <Button
            @size='sm'
            @variant={{if (this.isMode mode) 'default' 'outline'}}
            aria-pressed={{if (this.isMode mode) 'true' 'false'}}
            {{on 'click' (fn this.choose mode)}}
          >{{mode}}</Button>
        {{/each}}
      </div>
      <MapFollow @awareness={{@handle.awareness}} @camera={{CAMERA}} as |follow|>
        <MeridianMap
          class='demo-pane-canvas'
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

export const MapDemo = <template>
  <DemoRoom @kind='map' @seed={{seedMap}} as |handle name|>
    <MapPane @handle={{handle}} @label='Map of {{name}}' />
  </DemoRoom>
</template>

function seedSlides(handle: DocHandle): void {
  createDoc(handle, 'slides')
  const slides = openDoc(handle, 'slides')
  slides.put({ id: 'intro', title: 'Intro' })
  slides.put({ id: 'plan', title: 'Plan' })
  slides.put({ id: 'ship', title: 'Ship' })
}

const SLIDE_BODIES: Record<string, string> = {
  Intro: 'Two people look at one deck. Each person can choose a slide.',
  Plan: 'Follow a person: your deck then shows the slide of that person.',
  Ship: 'Choose a slide again: the follow stops.',
}
const slideBody = (title: string) => SLIDE_BODIES[title] ?? title

class SlidesPane extends Component<PaneSignature> {
  readonly follow = new FollowMachine()

  get slides() {
    return openDoc(this.args.handle, 'slides')
  }

  <template>
    <Slides
      @slides={{this.slides}}
      @label={{@label}}
      @awareness={{@handle.awareness}}
      @follow={{this.follow}}
      as |slide field title|
    >
      <p class='demo-slide-body' data-field={{field}}>{{slideBody title}}</p>
    </Slides>
  </template>
}

export const SlidesDemo = <template>
  <DemoRoom @kind='slides' @seed={{seedSlides}} as |handle name|>
    <SlidesPane @handle={{handle}} @label='Deck of {{name}}' />
  </DemoRoom>
</template>
