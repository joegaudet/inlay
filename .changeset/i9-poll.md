---
'@inlay-ts/core': minor
'@inlay-ts/ember': minor
'@inlay-ts/test-support': minor
---

Polls: `Poll` of `@inlay-ts/core` keeps one vote for each user as the key of the user id in the
map `votes:<poll>`, and `openDoc(handle, 'poll')` gives it. `<Poll>` shows the question, the
options with their votes and a button that closes the poll, and `PollHarness` reads it. A poll
is not a secure ballot.
