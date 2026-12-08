# 0003: A demo relay on Vercel Functions

Status: accepted (2026-12-08). The maintainer chose the relay in the demos program of
2026-12-08 (`~/dev/inlay-demos-plan.md`, branch 6). This ADR records the design.

## Context

Work item I14 adds a demo page for each kind. Each page has a "Start a room" button and a link
to copy, so a second person can open the room in a different browser. Two browsers need a server
between them. The demos must not need an account.

A public relay takes input from anyone. A room is not trusted: a client can send any document
name, any update and any awareness state. The relay must keep its cost and its storage small, and
it must not keep data for a long time.

Dovetail 2.0 has the parts: `createDovetailServer` with `authenticate`, `authorize`,
`validateUpdate` and limits, `nodeServer` for a Node HTTP server, and
`@dovetail-ts/server/postgres` with `PostgresDocPersistence`, `PostgresServerBus` (LISTEN and
NOTIFY) and `migrate`. Lumberyard runs a Dovetail server as one Vercel Function with a Postgres
bus (Lumberyard ADR-0007).

## Decisions

- **Where.** The relay is the private workspace app `relay/` (`inlay-relay`). It is not a
  package, and it is not published. It is one Vercel Function, `relay/api/index.ts`, which
  exports the Node HTTP server of `createRelay`. `relay/vercel.json` has the routes and the cron.
- **Plan and duration.** The Vercel team is on the Hobby plan. The function runs for 300 s or
  less (`maxDuration` 300, the Hobby limit). The daily cron is in the Hobby limits.
- **Reconnect.** A WebSocket closes when its function stops at 300 s. The Dovetail client then
  connects again by itself (`Connection` of `@dovetail-ts/core` 2.0: a dropped connection goes
  to `Reconnecting`, then connects after a backoff, and joins its rooms again). At each join,
  `DocSession` sends sync step 1 and its stored updates. So the two documents get each change
  that they did not get while the socket was closed.
- **Bus and storage.** The instances share Postgres: `PostgresDocPersistence` keeps the updates,
  and `PostgresServerBus` on the channel `inlay_relay` carries the live changes. LISTEN needs a
  direct connection (`DATABASE_LISTEN_URL`), because a pooler in transaction mode drops it.
- **Users.** `authenticate` gives each connection a new anonymous user id
  (`crypto.randomUUID()`). The relay does not read the token of the client.
- **Rooms.** `authorize` allows a join and a write only for a room name that matches
  `^inlay-demo:[a-z0-9-]{8,64}$`, for 24 hours after its first join. The table
  `inlay_relay_rooms` keeps the time of the first join. After 24 hours, the relay refuses the room
  on each join and each write, also on a connection that is open, and deletes its documents. The
  row of the room stays, so the name stays refused. Each instance keeps the time of a room in
  memory, so a write does not read the database.
- **Purge.** Vercel Cron calls `GET /api/cron/purge` one time each day. The route needs the
  header `Authorization: Bearer $CRON_SECRET`. It deletes the documents of each room that is older
  than 24 hours.
- **Content.** The relay keeps CRDT documents only, and it does not read them:
  - `handleWrite` refuses each store write with 403.
  - `validateUpdate` and the store refuse a document name that does not match
    `^[a-z0-9-]{1,40}$`.
  - A room keeps 16 documents or fewer.
  - A document keeps 1 MiB or less, as `PostgresDocPersistence` counts it: the bytes of the
    base64 text of its updates (about 768 KiB of binary updates). An update over the limit gets
    an error, and the document does not change.
  - A frame has 256 KiB or less.
  - The awareness states pass through the relay with the default check of Dovetail, which sets
    `state.user.id` to the anonymous id of the connection.
- **Rate.** A connection can send 150 frames each second, and join 4 rooms. A drag sends one
  update and one awareness frame for each pointer move, so a drag at 60 Hz sends 120 frames. An instance keeps 500
  connections or fewer.
- **Origin.** Only `https://joegaudet.com`, `https://ember-workbench.dev` and
  `http://localhost:<port>` can use the relay. The relay checks the `Origin` header of each HTTP
  request (and answers with `Access-Control-Allow-Origin`) and of each WebSocket upgrade, before
  the Dovetail routes see them. A request with no `Origin` or a different one gets 403. The purge
  route has no Origin check, because Vercel Cron sends none, and it needs the secret.
- **Tests.** The tests use PGlite for Postgres, and a real HTTP server on a free port. They run
  with `node --test` (`pnpm --filter inlay-relay test`). They are not in `pnpm gate`, because the
  gate script is a shared file. `pnpm gate` type-checks the relay.

## Consequences

- The demos work across browsers with no account, and a room goes away after one day.
- The relay is not a product. It has no auth, no backups and no history.
- An attacker can open many rooms. The limits keep each room small, and the purge removes them
  after one day. Vercel and the database plan limit the total cost.
- A page that uses a different origin (for example a preview deploy) cannot use the relay. The
  demos then fall back to a sync in the page, and show a note.
- The deploy is a maintainer step. This repo does not deploy.
