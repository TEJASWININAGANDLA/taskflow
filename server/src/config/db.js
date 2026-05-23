import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Railway provides DATABASE_URL automatically when a PostgreSQL service is linked.
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn(
    '[db] DATABASE_URL is not set. Set it locally in server/.env or link a Postgres plugin on Railway.'
  );
}

export const pool = new Pool({
  connectionString,
  // Railway's managed Postgres requires SSL in production but rejects it locally.
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected error on idle client', err);
});

/**
 * Thin query helper so callers don't have to manage clients manually.
 */
export const query = (text, params) => pool.query(text, params);

/**
 * Run a function inside a transaction. Automatically commits or rolls back.
 */
export const withTransaction = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};
