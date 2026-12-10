// The demo relay of Inlay (ADR 0003): a Dovetail server for anonymous demo rooms. It checks the
// Origin of each request and each WebSocket, gives each connection an anonymous user, allows
// only the rooms `inlay-demo:<id>` for 24 hours, keeps only CRDT documents, and limits each
// document, each room and each connection. Vercel Cron calls the purge.
import { randomUUID, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, Server, ServerResponse } from 'node:http'
import type { Duplex } from 'node:stream'
import { createDovetailServer, nodeServer } from '@dovetail-ts/server'
import type { DovetailServer, ServerLimits, User } from '@dovetail-ts/server'
import { PostgresDocPersistence, PostgresServerBus } from '@dovetail-ts/server/postgres'
import type { PgListener, PgQueryable } from '@dovetail-ts/server/postgres'
import { LimitedDocs } from './docs.ts'
import { allowedOrigin } from './origin.ts'
import { DOC, Rooms } from './rooms.ts'

/** The limits of the relay. */
export const LIMITS = {
  /** The bytes of one document, as the store counts them (base64): 1 MiB. */
  maxDocBytes: 1024 * 1024,
  /** The documents of one room: a demo page uses one or two. */
  maxDocsPerRoom: 16,
  /**
   * The frames per second of one connection. A drag sends one update and one awareness frame for
   * each pointer move (`DocSession` does not combine them), so 60 moves need 120 frames.
   */
  maxMessagesPerSecond: 150,
  /** The rooms that one connection can join. */
  maxRooms: 4,
  /** The open connections of one instance. */
  maxConnections: 500,
  /** The bytes of one frame. */
  maxMessageBytes: 256 * 1024,
} as const

/** The path of the purge that Vercel Cron calls. */
export const PURGE_PATH = '/api/cron/purge'

export interface RelayOptions {
  /** A `pg.Pool`, or PGlite in the tests. */
  db: PgQueryable
  /** The LISTEN of the bus: `pgListener` on a direct connection, or PGlite in the tests. */
  listener: PgListener
  /** The secret of Vercel Cron (`CRON_SECRET`). The purge refuses each call without it. */
  cronSecret?: string | undefined
  /** The clock of the room time limit. */
  now?: () => number
  /** The size limit of a document, in base64 bytes. Default `LIMITS.maxDocBytes`. */
  maxDocBytes?: number
  onError?: (error: unknown) => void
}

export interface Relay {
  server: DovetailServer
  /** The Node HTTP server. It does not listen: Vercel calls it, or a test calls `listen`. */
  http: Server
  rooms: Rooms
  close(): Promise<void>
}

const REFUSED = 'HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'

function sameSecret(given: string | undefined, secret: string | undefined): boolean {
  if (!secret || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(`Bearer ${secret}`)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function createRelay(options: RelayOptions): Promise<Relay> {
  const { db, listener, cronSecret, now = Date.now, onError = console.error } = options
  const rooms = new Rooms(db, now)
  const bus = await PostgresServerBus.open({ db, listener, channel: 'inlay_relay', onError })
  const { maxDocBytes, maxDocsPerRoom, ...limits } = LIMITS
  const serverLimits: Partial<ServerLimits> = limits
  const server = createDovetailServer<User>({
    // Each connection is a new anonymous user. The token of the client is not used.
    authenticate: () => ({ id: randomUUID() }),
    allowAnonymous: true,
    // Each join and each write: the room name, and the 24 hours of the room.
    authorize: (_user, room) => rooms.allow(room),
    // The relay keeps CRDT documents only. A store write has no place on the relay.
    handleWrite: () => ({
      ok: false,
      status: 403,
      errors: [{ status: '403', title: 'The demo relay keeps documents only.' }],
    }),
    validateUpdate: (_update, context) => DOC.test(context.doc),
    docs: new LimitedDocs(
      new PostgresDocPersistence(db, { maxDocBytes: options.maxDocBytes ?? maxDocBytes }),
      db,
      maxDocsPerRoom,
    ),
    limits: serverLimits,
    bus,
    onError,
  })

  const http = nodeServer(server, { path: '/' }) as Server
  // Put the Origin check before the listeners of the Dovetail routes and of the WebSocket.
  const requests = http.listeners('request') as ((
    req: IncomingMessage,
    res: ServerResponse,
  ) => void)[]
  const upgrades = http.listeners('upgrade') as ((
    req: IncomingMessage,
    socket: Duplex,
    head: Buffer,
  ) => void)[]
  http.removeAllListeners('request')
  http.removeAllListeners('upgrade')

  http.on('request', (req: IncomingMessage, res: ServerResponse) => {
    const path = new URL(req.url ?? '/', 'http://relay').pathname
    if (path === PURGE_PATH) {
      // Vercel Cron sends no Origin. It sends the secret.
      if (!sameSecret(req.headers.authorization, cronSecret)) {
        res.writeHead(401).end()
        return
      }
      rooms.purgeOld().then(
        purged =>
          res
            .writeHead(200, { 'content-type': 'application/json' })
            .end(JSON.stringify({ purged })),
        error => {
          onError(error)
          res.writeHead(500).end()
        },
      )
      return
    }
    const origin = req.headers.origin
    if (!allowedOrigin(origin)) {
      res.writeHead(403).end()
      return
    }
    res.setHeader('access-control-allow-origin', origin)
    res.setHeader('vary', 'Origin')
    if (req.method === 'OPTIONS') {
      res
        .writeHead(204, {
          'access-control-allow-methods': 'GET, POST, OPTIONS',
          'access-control-allow-headers': 'authorization, content-type',
          'access-control-max-age': '600',
        })
        .end()
      return
    }
    for (const listener of requests) listener.call(http, req, res)
  })

  http.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    if (!allowedOrigin(req.headers.origin)) {
      socket.end(REFUSED)
      socket.destroy()
      return
    }
    for (const listener of upgrades) listener.call(http, req, socket, head)
  })

  return {
    server,
    http,
    rooms,
    close: async () => {
      server.close()
      await bus.close()
      await new Promise<void>(done => http.close(() => done()))
      http.closeAllConnections()
    },
  }
}
