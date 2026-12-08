import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { isDestroying, registerDestructor } from '@ember/destroyable'
import { fn, hash } from '@ember/helper'
import { on } from '@ember/modifier'
import type Owner from '@ember/owner'
import { Button } from '@ember-joinery/ember'
import { views } from '@inlay-ts/core'
import type { PresenceAwareness } from '@inlay-ts/core'
import { cameraWriter, isUserMove, readCamera, sameCamera } from '@inlay-ts/meridian'
import type { Camera } from '@inlay-ts/meridian'
import { FollowMachine, FollowState } from '../../follow.ts'

/** A camera event of `<MeridianMap>`: its `viewState`, and the DOM event of a move of the user. */
export interface MapMoveEvent {
  viewState: Camera
  originalEvent?: unknown
}

/** What `<Inlay::MapFollow>` yields: the arguments `@viewState` and `@onMove` of the map. */
export interface MapFollowApi {
  camera: Camera
  onMove: (event: MapMoveEvent) => void
}

export interface MapFollowSignature {
  Args: {
    /** The awareness of the document. The component writes the camera to its field `view`. */
    awareness: PresenceAwareness
    /** The camera at the start. */
    camera: Camera
    /** The statechart of follow. The component makes one when it is absent. */
    follow?: FollowMachine
  }
  /** Put a `<MeridianMap @viewState={{map.camera}} @onMove={{map.onMove}}>` in the block. */
  Blocks: { default: [map: MapFollowApi] }
  Element: HTMLElement
}

/**
 * Follow mode for a map (FR-11, ADR 0002). The component owns the camera: it gives it to the map
 * in its block, and writes it to the awareness at most 10 times each second. When the user
 * follows a person, the camera is the camera of the person until the user pans or zooms. A move
 * that the map makes to follow has no original event, so it does not stop follow.
 */
export default class MapFollow extends Component<MapFollowSignature> {
  /** Changes at each change of the awareness or follow, so the getters read again. */
  @tracked private changes = 0
  @tracked private own: Camera
  readonly machine: FollowMachine
  readonly #write

  constructor(owner: Owner, args: MapFollowSignature['Args']) {
    super(owner, args)
    this.machine = args.follow ?? new FollowMachine()
    this.own = args.camera
    this.#write = cameraWriter(args.awareness)
    // Write the camera soon, so a person can follow this user before the user moves. The write
    // waits for the end of the render: it changes the state of the other maps in the page.
    void Promise.resolve().then(() => {
      if (!isDestroying(this)) this.#write(args.camera)
    })
    const stop = args.awareness.onChange(() => this.#remote())
    registerDestructor(this, () => {
      stop()
      this.#write.cancel()
    })
  }

  get following(): boolean {
    void this.changes
    return this.machine.matches(FollowState.Following)
  }

  /** The camera that the map shows. */
  get camera(): Camera {
    void this.changes
    return (this.following && readCamera(this.machine.lastView)) || this.own
  }

  get cameraText(): string {
    return JSON.stringify(this.camera)
  }

  /** The other people with a camera in their view, one time each. */
  get people() {
    void this.changes
    const seen = new Set<string>()
    return views(this.args.awareness).filter(peer => {
      if (readCamera(peer.value) === null || seen.has(peer.user.id)) return false
      seen.add(peer.user.id)
      return true
    })
  }

  get status(): string {
    const person = this.people.find(peer => peer.user.id === this.machine.person)
    return this.following && person ? `Following ${person.user.name}` : ''
  }

  onMove = (event: MapMoveEvent) => {
    const camera = readCamera(event.viewState)
    if (!camera) return
    if (this.following) {
      // The map moves to the followed camera: only a move of the user stops follow.
      if (!isUserMove(event)) return
      this.machine.moved()
    }
    this.own = camera
    this.changes++
    this.#write(camera)
  }

  follow = (person: string) => {
    this.machine.follow(person)
    this.#remote()
  }

  unfollow = () => {
    if (this.machine.can.unfollow) this.machine.unfollow()
    this.changes++
  }

  /** Gives the camera of the followed person to the statechart, or stops when the person left. */
  #remote(): void {
    this.changes++
    if (!this.machine.matches(FollowState.Following)) return
    const person = views(this.args.awareness).find(peer => peer.user.id === this.machine.person)
    const camera = person ? readCamera(person.value) : null
    if (camera) {
      this.machine.view(camera)
      if (sameCamera(camera, this.own)) return
      // A follower shows the camera of the person, so a person who follows the follower sees it.
      this.own = camera
      this.#write(camera)
    } else {
      this.machine.left()
    }
  }

  <template>
    <section
      data-test-inlay-map
      data-state={{if this.following 'following' 'idle'}}
      data-camera={{this.cameraText}}
      style='display: grid; gap: 0.5rem'
      ...attributes
    >
      {{yield (hash camera=this.camera onMove=this.onMove)}}
      <div style='display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem'>
        {{#each this.people key='clientId' as |peer|}}
          <Button
            @variant='secondary'
            @size='sm'
            data-test-inlay-map-follow
            {{on 'click' (fn this.follow peer.user.id)}}
          >Follow <span data-test-inlay-map-person>{{peer.user.name}}</span></Button>
        {{/each}}
        <span role='status' data-test-inlay-map-status>{{this.status}}</span>
        {{#if this.following}}
          <Button
            @variant='ghost'
            @size='sm'
            data-test-inlay-map-unfollow
            {{on 'click' this.unfollow}}
          >Stop follow</Button>
        {{/if}}
      </div>
    </section>
  </template>
}
