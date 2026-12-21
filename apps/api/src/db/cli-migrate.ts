import 'dotenv/config';
import { PGlite } from '@electric-sql/pglite';
import { loadEnv } from '../config/env.js';
import { createPgPoolAdapter, type DbAdapter, type DbTransactionClient } from './client.js';
import { runMigrations } from './migrate.js';

export async function createPgliteAdapter(dataDir?: string): Promise<DbAdapter> {
  const pg = await PGlite.create(dataDir);

  return {
    kind: 'pglite',
    async query<TRow = Record<string, unknown>>(sql: string, params?: unknown[]) {
      const res = await pg.query<TRow>(sql, params);
      return { rows: res.rows };
    },
    async execMultiStatement(sql: string) {
      await pg.exec('BEGIN');
      try {
        await pg.exec(sql);
        await pg.exec('COMMIT');
      } catch (err) {
        await pg.exec('ROLLBACK');
        throw err;
      }
    },
    async withTransaction<T>(fn: (tx: DbTransactionClient) => Promise<T>): Promise<T> {
      await pg.exec('BEGIN');
      try {
        const tx: DbTransactionClient = {
          async query<TRow = Record<string, unknown>>(sql: string, params?: unknown[]) {
            const res = await pg.query<TRow>(sql, params);
            return { rows: res.rows };
          },
          async execMultiStatement(sql: string) {
            await pg.exec(sql);
          },
        };
        const result = await fn(tx);
        await pg.exec('COMMIT');
        return result;
      } catch (err) {
        await pg.exec('ROLLBACK');
        throw err;
      }
    },
    async ping() {
      try {
        await pg.query('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },
    async close() {
      await pg.close();
    },
  };
}

export async function resolveDatabaseAdapter(env: ReturnType<typeof loadEnv>): Promise<DbAdapter> {
  if (env.USE_EMBEDDED_PG) {
    return createPgliteAdapter('./.pglite-dev');
  }
  if (!env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL təyin edilməyib. Xarici PostgreSQL 16 ünvanını .env faylında göstərin və ya yalnız yerli test üçün USE_EMBEDDED_PG=true təyin edin.'
    );
  }
  return createPgPoolAdapter(env.DATABASE_URL);
}

async function main(): Promise<void> {
  const env = loadEnv();
  const db = await resolveDatabaseAdapter(env);

  try {
    const reachable = await db.ping();
    if (!reachable) {
      throw new Error(
        'PostgreSQL 16 serverinə qoşulmaq mümkün olmadı. Docker konteynerinin (127.0.0.1:5435) işlədiyini yoxlayın.'
      );
    }
    const result = await runMigrations(db);
    console.log(
      JSON.stringify({
        mode: db.kind === 'pglite' ? 'embedded-postgresql-16' : 'external-postgresql-16',
        applied: result.applied,
        skipped: result.skipped,
      })
    );
  } finally {
    await db.close();
  }
}

if (process.argv[1]?.endsWith('cli-migrate.ts')) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  });
}
