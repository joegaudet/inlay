// The settings of the relay, from the environment of the Vercel Function (ADR 0003).

export interface RelayEnv {
  /** The pooled connection of the queries. */
  url: string
  /** The direct connection of LISTEN: a pooler in transaction mode drops it. */
  listenUrl: string
  /** The secret of Vercel Cron. Without it, the purge refuses each call. */
  cronSecret: string | undefined
}

/** Reads the settings. A missing URL stops the start, with the name of the variable. */
export function readEnv(env: Record<string, string | undefined>): RelayEnv {
  const url = env['DATABASE_URL']
  if (!url) throw new Error('Set DATABASE_URL: the relay keeps its documents in Postgres.')
  const listenUrl = env['DATABASE_LISTEN_URL']
  if (!listenUrl) {
    throw new Error('Set DATABASE_LISTEN_URL: a direct Postgres connection, for LISTEN.')
  }
  return { url, listenUrl, cronSecret: env['CRON_SECRET'] }
}
