# Map

A map document keeps the features that people draw on a Meridian map. Each feature is one
record of `records:map`, with its id as the key, so the changes of two different features merge.
It works on each engine.

## Bind Meridian Draw

`drawSync(records)` of `@inlay-ts/meridian` binds `<Draw>` of `@meridian-ts/draw` to the records:

```ts
const handle = yjsEngine().create()
createDoc(handle, 'map')
const sync = drawSync(openDoc(handle, 'map'))
sync.onChange([
  {
    id: '0b5e9c1e-6d1f-4c39-9a0e-1f2b3c4d5e61',
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-123.14, 49.3] },
    properties: { mode: 'point', selected: true },
  },
])
sync.features() // the point, without `selected`
```

- `onChange` goes to `@onChange` of `<Draw>`. It writes only the features that changed.
- It does not write a feature that the user still draws (`properties.currentlyDrawing`), or the
  helper points of terra-draw.
- It removes a feature only when the user deletes it.
- `features()` goes to `@features`. It reads only valid features from the document: an id that is
  a UUID v4, a point, a line or a polygon with valid coordinates, and a known mode.
- `subscribe(listener)` calls the listener after each remote change.

`<Draw>` changes only the features with a changed id, so the feature that a person draws stays.
A remote change drops the selection in `<Draw>`.

## Follow a person

`<MapFollow>` of `@inlay-ts/ember` owns the camera. It gives `camera` and `onMove` to the map in
its block, and writes the camera to the awareness field `view`, at most 10 times each second. It
uses the follow statechart of the slides:

```ts
class SharedMap extends Component<{ Args: { features: Records; awareness: PresenceAwareness } }> {
  @tracked features: StoredFeature[]
  readonly sync: DrawSync

  constructor(owner: Owner, args: { features: Records; awareness: PresenceAwareness }) {
    super(owner, args)
    this.sync = drawSync(args.features)
    this.features = this.sync.features()
    registerDestructor(
      this,
      this.sync.subscribe(() => (this.features = this.sync.features())),
    )
  }

  <template>
    <MapFollow @awareness={{@awareness}} @camera={{camera}} as |follow|>
      <MeridianMap
        style='height: 320px'
        @mapStyle={{STYLE}}
        @viewState={{follow.camera}}
        @onMove={{follow.onMove}}
        as |map|
      >
        <Draw
          @map={{map}}
          @mode='polygon'
          @features={{this.features}}
          @onChange={{this.sync.onChange}}
        />
      </MeridianMap>
    </MapFollow>
  </template>
}
```

While the user follows a person, the camera is the camera of that person. A move that the map
makes to follow has no original event, so it does not stop follow. When the user pans or zooms,
follow stops, and the component writes the camera of the user again.

`MapHarness` reads the camera and the people to follow:

```ts
const map = new MapHarness(ember())
await map.follow('Ben')
await map.state.should.equal('following')
await map.camera.should.deep.equal(rome)
```
