# 0002: One Switchyard statechart for follow mode

Status: proposed (2026-12-08). It needs the maintainer's approval of a new dependency. It is
open decision G15 of [the plan](../plan.md).

## Context

FR-11 of the PRD "Co-edited Document Types" (`docs/prd/2026-12-07-co-edited-document-types/`)
adds follow mode. Each client writes its view (canvas viewport, map camera or slide id) to the
awareness field `view`, at most 10 times each second. Follow copies the view of the chosen person
until the user pans, zooms or changes slide.

Three kinds have follow: slides (work item I8), the whiteboard (I11) and maps (I12). Each one is
blocked now. Without one shared model, each kind writes the same start and stop rules again.

Follow is local state of one client. It is not in the document, so the CRDT does not merge it.
State that is in the document (for example, a poll that is open or closed) must not be in a
statechart of one client, because two peers can then show different states.

Switchyard (`@switchyard-ts/core`, 0.8.0 on npm) is the statechart library of the Workbench. It
writes a statechart as a class with a `State` enum and decorated event methods. Dovetail uses it
for the life cycle of a connection (`ConnectionMachine` in `@dovetail-ts/core`). The Inlay
`test-app` and `docs-app` already have `@switchyard-ts/core`, `@switchyard-ts/ember` and
`@switchyard-ts/graph` 0.8.0. No Inlay package has it.

## Decisions

- Follow mode is one Switchyard statechart, `FollowMachine`, that each kind with follow uses.
- The states are `idle` and `following`. The context of `following` is the id of the person.
- The events are:

  | Event      | From        | To          | What it does                              |
  | ---------- | ----------- | ----------- | ----------------------------------------- |
  | `follow`   | `idle`      | `following` | Keeps the id of the person.               |
  | `follow`   | `following` | `following` | Changes to a different person.            |
  | `view`     | `following` | `following` | Gives the view of the person to the kind. |
  | `moved`    | `following` | `idle`      | The user pans, zooms or changes slide.    |
  | `left`     | `following` | `idle`      | The person is no longer in the awareness. |
  | `unfollow` | `following` | `idle`      | The user stops follow.                    |

- The PRD does not say what occurs when the person leaves. The event `left` is a proposal. Add it
  to FR-11 if the maintainer agrees.
- The statechart does not write the view. The limit of 10 writes each second stays with the
  client that writes its view.
- The Jig stories of follow show the live chart with `<SwitchyardDebug>` of
  `@switchyard-ts/ember/debug`. The guide shows the diagram from `toMermaid` of
  `@switchyard-ts/graph`.

## Open points

- **The package.** `@inlay-ts/core` has no runtime dependency, so the statechart is not there.
  Dovetail writes its statechart in a plain TypeScript package. The Ember addon of Inlay compiles
  decorators with `decorator-transforms`. Nobody has checked that it compiles the decorators of
  Switchyard. A spike decides between `@inlay-ts/ember` and a new plain TypeScript package. A new
  package needs a reference in the root `tsconfig.json`, which is a shared file.
- **The dependency.** `@switchyard-ts/core` is not in the approved dependencies (G5). It has the
  peer dependency `@real-enums/core`. The maintainer must approve both.

## Alternatives

- **Plain code in each kind.** No new dependency. Three copies of the same rules, and no chart to
  show or test.
- **A shared function with no statechart.** One copy of the rules, but no chart for the stories
  and the guide, and not the pattern of Dovetail.
- **A statechart for state in the document (poll open or closed).** Refused: the document is the
  source of truth, and a local statechart can disagree with it.

## Consequences

- The start and stop rules of follow are in one place, with tests on each transition.
- The stories and the guide can show the chart of follow.
- An Inlay package gets `@switchyard-ts/core` and `@real-enums/core` as dependencies. The
  lockfile changes.
- Nothing uses the statechart until I8, I11 or I12 starts.
