import pg from 'pg';

export interface DbQueryResult<TRow = Record<string, unknown>> {
  rows: TRow[];
}

export interface DbTransactionClient {
  query<TRow = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<DbQueryResult<TRow>>;
  execMultiStatement(sql: string): Promise<void>;
}

export interface DbAdapter extends DbTransactionClient {
  readonly kind: 'pg-pool' | 'pglite';
  withTransaction<T>(fn: (tx: DbTransactionClient) => Promise<T>): Promise<T>;
  ping(): Promise<boolean>;
  close(): Promise<void>;
}

export function createPgPoolAdapter(
  connectionString: string,
  onPoolError?: (err: Error) => void
): DbAdapter {
  const pool = new pg.Pool({
    connectionString,
    max: process.env.VERCEL ? 5 : 15,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 15_000,
    query_timeout: 15_000,
  });

  pool.on('error', (err) => {
    if (onPoolError) {
      onPoolError(err);
    } else {
      console.error('Unexpected idle PostgreSQL pool client error:', err.message);
    }
  });

  return {
    kind: 'pg-pool',
    async query<TRow = Record<string, unknown>>(sql: string, params?: unknown[]) {
      const res = await pool.query(sql, params);
      return { rows: res.rows as TRow[] };
    },
    async execMultiStatement(sql: string) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async withTransaction<T>(fn: (tx: DbTransactionClient) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const tx: DbTransactionClient = {
          async query<TRow = Record<string, unknown>>(sql: string, params?: unknown[]) {
            const res = await client.query(sql, params);
            return { rows: res.rows as TRow[] };
          },
          async execMultiStatement(sql: string) {
            await client.query(sql);
          },
        };
        const result = await fn(tx);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async ping() {
      try {
        await pool.query('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },
    async close() {
      await pool.end();
    },
  };
}
