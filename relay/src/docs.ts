// The store of the documents of the relay. The content of a room is not trusted: the store
// refuses a document name that does not match `DOC`, and more documents in a room than the limit.
// `PostgresDocPersistence` limits the size of each document.
import type { DocPersistence } from '@dovetail-ts/server'
import type { PgQueryable } from '@dovetail-ts/server/postgres'
import { DOC } from './rooms.ts'

export class LimitedDocs implements DocPersistence {
  /** The documents of each room that this instance saw. */
  readonly #docs = new Map<string, Set<string>>()

  readonly store: DocPersistence
  readonly db: PgQueryable
  readonly maxDocsPerRoom: number

  constructor(store: DocPersistence, db: PgQueryable, maxDocsPerRoom: number) {
    this.store = store
    this.db = db
    this.maxDocsPerRoom = maxDocsPerRoom
  }

  async append(room: string, doc: string, update: string): Promise<void> {
    if (!DOC.test(doc)) throw new Error(`The relay refuses the document name "${doc}".`)
    const docs = await this.#docsOf(room)
    if (!docs.has(doc) && docs.size >= this.maxDocsPerRoom) {
      throw new Error(`A room of the relay keeps ${this.maxDocsPerRoom} documents.`)
    }
    await this.store.append(room, doc, update)
    docs.add(doc)
  }

  async load(room: string, doc: string): Promise<string[]> {
    return DOC.test(doc) ? this.store.load(room, doc) : []
  }

  async #docsOf(room: string): Promise<Set<string>> {
    let docs = this.#docs.get(room)
    if (!docs) {
      const { rows } = await this.db.query<{ doc: string }>(
        'select doc from dovetail_docs where room = $1',
        [room],
      )
      docs = new Set(rows.map(row => row.doc))
      this.#docs.set(room, docs)
    }
    return docs
  }
}
