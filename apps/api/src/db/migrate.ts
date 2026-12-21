import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DbAdapter } from './client.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MIGRATIONS_DIR = path.resolve(currentDir, '../../../../infra/migrations');
const MIGRATION_ADVISORY_LOCK_ID = 72849101;

export interface MigrationRunSummary {
  applied: string[];
  skipped: string[];
}

export async function runMigrations(
  db: DbAdapter,
  migrationsDir: string = DEFAULT_MIGRATIONS_DIR
): Promise<MigrationRunSummary> {
  const entries = await fs.readdir(migrationsDir);
  const sqlFiles = entries.filter((name) => name.endsWith('.sql')).sort();

  const applied: string[] = [];
  const skipped: string[] = [];

  // Serialize concurrent multi-replica deployments on PostgreSQL using a transaction-level advisory lock
  await db.withTransaction(async (tx) => {
    if (db.kind === 'pg-pool') {
      await tx.query('SELECT pg_advisory_xact_lock($1)', [MIGRATION_ADVISORY_LOCK_ID]);
    }

    await tx.execMultiStatement(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const existing = await tx.query<{ version: string }>(
      'SELECT version FROM schema_migrations ORDER BY version ASC'
    );
    const appliedSet = new Set(existing.rows.map((r) => r.version));

    for (const file of sqlFiles) {
      if (appliedSet.has(file)) {
        skipped.push(file);
        continue;
      }

      const fullSql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
      await tx.execMultiStatement(fullSql);
      await tx.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
      applied.push(file);
    }
  });

  return { applied, skipped };
}
