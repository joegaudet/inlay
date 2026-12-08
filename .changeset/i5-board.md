---
'@inlay-ts/lattice': minor
---

`board(map, { lane })` gives a Lattice board on a map of cards with a string rank: `items()`,
`add`, `move` (the `@onMove` of a `LatticeBoard`) and `onChange`. Number ranks from a board
before Inlay sort first, and a card that moves gets a string rank. `compareBoardRanks` sorts the
two kinds of rank.
