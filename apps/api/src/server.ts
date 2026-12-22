import 'dotenv/config';
import { buildApp } from './build-app.js';
import { loadEnv } from './config/env.js';
import { resolveDatabaseAdapter } from './db/cli-migrate.js';
import { runMigrations } from './db/migrate.js';

async function startServer(): Promise<void> {
  const env = loadEnv();
  const db = await resolveDatabaseAdapter(env);

  if (db.kind === 'pglite') {
    await runMigrations(db);
  }

  const app = await buildApp({ env, db });

  const shutdown = async () => {
    await app.close();
    await db.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ host: env.API_HOST, port: env.API_PORT });
}

startServer().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
