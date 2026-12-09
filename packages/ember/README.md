# @inlay-ts/ember

Inlay for Ember: the outline, poll, slides and presence components, on Joinery.

| Component        | What it shows                                                           |
| ---------------- | ----------------------------------------------------------------------- |
| `<PresenceRing>` | A ring with the name of each other person who selects a record or field |
| `<Outline>`      | A tree of records, with a keyboard path for each move                   |
| `<Poll>`         | A poll with one vote for each user (not a secure ballot)                |
| `<Slides>`       | A deck of ranked slides, with a Tiptap field for each slide and follow  |

`FollowMachine` is the Switchyard statechart of follow mode (ADR 0002). Its states are `idle`
and `following`.

The guide (`docs-app`) shows each component. Work items I6, I8 and I9 of
[the plan](../../docs/plan.md) add the outline, the slides and the poll.

MIT licence.
