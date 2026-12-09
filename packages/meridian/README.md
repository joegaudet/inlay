# @inlay-ts/meridian

Co-edited Meridian maps on Inlay (FR-10 and FR-11 of the PRD).

```ts
import { drawSync } from '@inlay-ts/meridian'

const sync = drawSync(openDoc(handle, 'map'))
```

```hbs
<Draw @map={{map}} @features={{this.features}} @onChange={{sync.onChange}} />
```

- `drawSync(records, { origin })` keeps each feature of Meridian Draw as one record by its id
  (a UUID v4). It never writes a feature in progress or a helper point of terra-draw. It reads
  only valid features from the document. `subscribe` calls a listener after each remote change.
- `cameraWriter(awareness)` writes the camera to the awareness field `view`, at most 10 times
  each second. `readCamera`, `sameCamera` and `isUserMove` help a follow view.
- `<MapFollow>` of `@inlay-ts/ember` uses them to follow the camera of a person.

Peer dependencies: `@meridian-ts/ember` and `@meridian-ts/draw` 1.4 or later. The package types
them structurally, so it has no runtime dependency on them.

MIT licence.
