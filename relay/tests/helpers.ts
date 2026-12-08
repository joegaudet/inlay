// Helpers of the relay tests: a PGlite database with the tables, and a clock that the test moves.
import { PGlite } from '@electric-sql/pglite'
import { migrate } from '@dovetail-ts/server/postgres'
import { Rooms } from '../src/rooms.ts'

export const HOUR = 60 * 60 * 1000

/** A clock at a fixed time. `advance` moves it. */
export function clock(start = Date.UTC(2026, 11, 8)) {
  let time = start
  return { now: () => time, advance: (ms: number) => (time += ms) }
}

/** A new PGlite database with the Dovetail tables and the room table. */
export async function database() {
  const db = new PGlite()
  await migrate(db)
  await new Rooms(db).migrate()
  return db
}

/** Stores one update of the document `doc` of `room`, as the Dovetail store does. */
export async function storeUpdate(db: PGlite, room: string, doc: string) {
  await db.query(
    'insert into dovetail_docs (room, doc, bytes) values ($1, $2, 4) on conflict do nothing',
    [room, doc],
  )
  await db.query('insert into dovetail_doc_updates (room, doc, body) values ($1, $2, $3)', [
    room,
    doc,
    'AAAA',
  ])
}

/** The count of the stored updates of `room`. */
export async function updates(db: PGlite, room: string) {
  const { rows } = await db.query<{ n: number }>(
    'select count(*)::int as n from dovetail_doc_updates where room = $1',
    [room],
  )
  return rows[0]?.n ?? 0
}
