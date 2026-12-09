import { Harness, testId } from '@harnessed-ts/core'
import { InlayHarness } from './inlay-harness'

/** The camera of a map: the centre, the zoom, the bearing and the pitch. */
export interface MapCamera {
  lng: number
  lat: number
  zoom: number
  bearing: number
  pitch: number
}

/** `<Inlay::MapFollow>`: follow mode for a map. `state()` is `idle` or `following`. */
@Harness({ host: testId('inlay-map') })
export class MapHarness extends InlayHarness {
  /** The camera that the component gives to the map. */
  async camera(): Promise<MapCamera | null> {
    const text = await this.self.attribute('data-camera')
    return text ? (JSON.parse(text) as MapCamera) : null
  }

  /** The names of the people that the user can follow. */
  async people(): Promise<string[]> {
    return this.elementBy(testId('inlay-map-person')).texts()
  }

  /** Follows the person `name`. */
  async follow(name: string): Promise<void> {
    const index = (await this.people()).indexOf(name)
    if (index === -1) throw new Error(`The map has nobody named "${name}" to follow.`)
    await this.elementBy(testId('inlay-map-follow')).nth(index).click()
  }

  /** Stops follow. */
  async unfollow(): Promise<void> {
    await this.elementBy(testId('inlay-map-unfollow')).click()
  }

  /** The status of follow, for example `Following Ben`. Empty when idle. */
  async status(): Promise<string> {
    return (await this.elementBy(testId('inlay-map-status')).text()).trim()
  }
}
