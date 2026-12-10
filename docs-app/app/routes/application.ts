import Route from '@ember/routing/route'
import { service } from '@ember/service'
import rehypeShikiFromHighlighter from '@shikijs/rehype/core'
import { setupKolay } from 'kolay/setup'
import type RouterService from '@ember/routing/router-service'
import type { Manifest } from 'kolay'
import { highlighter, LANG_ALIAS, THEMES } from '../highlight.ts'
import { routeLinks } from '../links.ts'
import { CodeDemo, FormDemo, OutlineDemo, PollDemo } from '../components/demo/simple.gts'
import { BoardDemo, MapDemo, SlidesDemo, WhiteboardDemo } from '../components/demo/rich.gts'
import { SheetDemo } from '../components/demo/sheet.gts'

export default class ApplicationRoute extends Route {
  @service declare router: RouterService

  constructor(...args: ConstructorParameters<typeof Route>) {
    super(...args)
    routeLinks(this, this.router)
  }

  async model(): Promise<{ manifest: Manifest }> {
    const shiki = await highlighter()

    const manifest = await setupKolay(this, {
      // The demo pages (docs-app/app/templates/demos) render these.
      topLevelScope: {
        BoardDemo,
        CodeDemo,
        FormDemo,
        MapDemo,
        OutlineDemo,
        PollDemo,
        SheetDemo,
        SlidesDemo,
        WhiteboardDemo,
      },
      rehypePlugins: [
        [
          rehypeShikiFromHighlighter,
          shiki,
          { themes: THEMES, defaultColor: 'light-dark()', langAlias: LANG_ALIAS },
        ],
      ],
    })

    return { manifest }
  }
}
