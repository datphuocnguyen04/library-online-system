import { Pool, type PoolConfig } from 'pg';
import { RDS_CA_BUNDLE } from './rds-ca';

const connectionString = process.env.DATABASE_URL;

const config: PoolConfig = {
  connectionString,
  // Serverless compute runs many small instances: keep each pool small so
  // the database (db.t4g.micro) doesn't run out of connections.
  max: Number(process.env.DB_POOL_MAX || 5),
  idleTimeoutMillis: 10_000,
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

export default pool;
