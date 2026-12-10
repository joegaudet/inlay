import Route from '@ember/routing/route'
import { service } from '@ember/service'
import type RouterService from '@ember/routing/router-service'
import type DemoLocationService from '../services/demo-location.ts'

/**
 * The guide has no landing page of its own: start at the introduction. The frame of the live demo
 * on the landing page loads `guide/#hero`, a file that the server always has, and goes to the
 * hero route.
 */
export default class IndexRoute extends Route {
  @service declare router: RouterService
  @service('demo-location') declare location: DemoLocationService

  beforeModel() {
    if (this.location.hash === '#hero') this.router.replaceWith('hero')
    else this.router.replaceWith('/getting-started/introduction.md')
  }
}
