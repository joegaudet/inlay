# Poll

A poll document keeps a question, its options and one vote for each user.

**A poll is not a secure ballot.** The votes are in the document, and a client can write a vote
with the id of a different user. Use a poll to choose a lunch day, not for a vote with
consequences.

## Make a poll

`openDoc(handle, 'poll')` gives the `Poll` of a poll document. `new Poll(handle, id)` gives a
poll with its own id, and a document can have more than one:

```ts
const poll = new Poll(handle)
poll.setup('Which day for lunch?', [
  { id: 'tue', label: 'Tuesday' },
  { id: 'thu', label: 'Thursday' },
])
```

The question and the options are in the map `poll:<id>`. The default id is `poll`.

## Vote

A vote is the key of the user id in the map `votes:<id>`, so each user has one vote. A new vote
replaces the old one. When a user votes on two devices offline, the two devices show the same
single vote after they sync. The tally counts the votes on read:

```ts
poll.vote('ana', 'tue')
poll.vote('ana', 'thu')
poll.tally() // { tue: 0, thu: 1 }
```

`poll.close()` closes the poll, and the client then refuses new votes. `poll.open()` opens it
again.

## Show the poll

```ts
await render(<template><PollView @poll={{poll}} @user='ana' /></template>)
```

`@user` is the id of the local user. The component shows each option with its votes, as a
Joinery radio group, and a button that closes or opens the poll.

## Test it

`PollHarness` reads the question, the tally and the vote of the user, and votes:

```ts
const view = new PollHarness(ember())
await view.choose('Tuesday')
await view.tally.should.deep.equal(['Tuesday: 1 vote', 'Thursday: 0 votes'])
```
