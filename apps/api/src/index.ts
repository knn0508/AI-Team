import { buildApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createPgPoolAdapter } from './db/client.js';

// Vercel serverless entrypoint: export the Fastify instance instead of calling listen().
// Never import cli-migrate.ts / @electric-sql/pglite in production serverless runtime.
const env = loadEnv();
if (!env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL təyin edilməyib. Vercel Environment Variables bölməsində əlavə edin.'
  );
}

const db = createPgPoolAdapter(env.DATABASE_URL);
const app = await buildApp({ env, db });
await app.ready();

export default app;
