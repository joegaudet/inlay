# Outline

`<Outline>` shows the records of an outline document as a tree. It uses the `tree` and
`treeitem` roles, and each move has a keyboard path.

## The records

An outline document gives its records: `openDoc(handle, 'outline')`. Each record has a `title`.
In a test or a story, records on a `MemoryMap` do the same with no CRDT engine:

```ts
const items = records(new MemoryMap())
items.put({ id: 'plan', title: 'Plan the release' })
items.put({ id: 'prd', title: 'Write the PRD' })
```

## Show the outline

```ts
await render(<template><Outline @records={{items}} @label='Release plan' /></template>)
```

`@label` is the accessible name of the tree. Give `@awareness` to write the selection of the
focused item, and to show a ring with the name of each other person who selects an item.

## The keyboard

| Key                        | What it does                                           |
| -------------------------- | ------------------------------------------------------ |
| ArrowUp, ArrowDown         | Moves the focus to the item above or below.            |
| ArrowRight                 | Opens a closed item, or moves the focus to its child.  |
| ArrowLeft                  | Closes an open item, or moves the focus to its parent. |
| Tab                        | Makes the item a child of the item above it.           |
| Shift+Tab                  | Moves the item after its parent.                       |
| Alt+ArrowUp, Alt+ArrowDown | Moves the item before or after its sibling.            |

A closed item shows the number of its children. Which items are closed is local state: it is
not in the document.

## Concurrent moves

The tree reads the records with the read rule of `@inlay-ts/core`. A record with a deleted
parent shows under the root. When two people move two items under each other at the same time,
the item with the smallest id shows under the root. Each record shows one time.

## Test it

`OutlineHarness` reads the visible items and presses keys on an item:

```ts
const outline = new OutlineHarness(ember())
await outline.press('Write the PRD', 'Tab')
await outline.lines.should.deep.equal(['Plan the release', '  Write the PRD'])
```
