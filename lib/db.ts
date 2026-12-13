import { Pool, type PoolClient, type PoolConfig } from 'pg';
import { RDS_CA_BUNDLE } from './rds-ca';

const connectionString = process.env.DATABASE_URL;

const config: PoolConfig = {
  connectionString,
  // Serverless runs many copies of the app at once and each copy has its own
  // pool. The RDS db.t4g.micro allows 79 connections (74 for the app), so keep
  // each pool tiny and give idle connections back quickly.
  max: Number(process.env.DB_POOL_MAX || 2),
  idleTimeoutMillis: 3_000,
  connectionTimeoutMillis: 10_000,
};

// Amazon RDS: require TLS and verify the server certificate against the
// Amazon RDS root CAs (they are not in Node's default trust store).
if (connectionString && connectionString.includes('.rds.amazonaws.com')) {
  // sslmode=... in the URL would override the settings below, so drop it.
  const url = new URL(connectionString);
  ['sslmode', 'ssl', 'sslrootcert', 'sslcert', 'sslkey'].forEach((p) => url.searchParams.delete(p));
  config.connectionString = url.toString();
  config.ssl = { rejectUnauthorized: true, ca: RDS_CA_BUNDLE };
}

const pool = new Pool(config);

// --- Wait and retry when the database is momentarily full ------------------
// PostgreSQL error 53300 = "too many connections" / "remaining connection
// slots are reserved". Instead of failing the request, wait a little (growing,
// randomized delay) and try again: a burst then costs some latency, not errors.
const RETRY_DELAYS_MS = [100, 200, 400, 600, 800, 1000]; // about 3 s in total

function isTooManyConnections(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  return e?.code === '53300' || /too many (clients|connections)|remaining connection slots/i.test(e?.message || '');
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rawConnect = pool.connect.bind(pool) as () => Promise<PoolClient>;

async function connectWithRetry(): Promise<PoolClient> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await rawConnect();
    } catch (err) {
      if (!isTooManyConnections(err) || attempt >= RETRY_DELAYS_MS.length) throw err;
      const base = RETRY_DELAYS_MS[attempt];
      await sleep(base / 2 + Math.random() * base); // jitter: copies don't retry in lockstep
    }
  }
}

// pool.query() uses pool.connect(callback) internally, so patching connect
// covers both `await pool.connect()` and `pool.query(...)`.
pool.connect = ((callback?: (err: Error | undefined, client?: PoolClient, done?: (release?: unknown) => void) => void) => {
  const promise = connectWithRetry();
  if (!callback) return promise;
  promise.then(
    (client) => callback(undefined, client, (release?: unknown) => client.release(release as boolean | Error | undefined)),
    (err) => callback(err as Error),
  );
  return undefined;
}) as typeof pool.connect;

export default pool;
