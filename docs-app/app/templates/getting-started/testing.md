# Testing

Each Inlay component has a harness in `@inlay-ts/test-support`. A harness reads the component
the way a person reads it, so a test does not query the DOM. Each harness extends
`InlayHarness`, which reads the state (the `data-state` attribute) and the text of its host.

## Read an element

`InlayHarness.at` reads any element. Use the Ember driver of Harnessed and the `should`
matchers:

```ts
const poll = InlayHarness.at(ember(), testId('poll'))
await poll.state.should.equal('open')
await poll.text.should.equal('Lunch: 3 votes')
```

## The harness of a component

The harness classes of the components are in `@inlay-ts/test-support`, because they use
standard decorators and an Ember app compiles the legacy ones. Each harness class sets the host
of its component:

```ts
@Harness({ host: testId('poll') })
class PollHarness extends InlayHarness {}
```
