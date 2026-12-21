import { buildApp } from './app.js';
import { loadEnv } from './config/env.js';
import { resolveDatabaseAdapter } from './db/cli-migrate.js';

// Vercel entrypoint: export the Fastify instance instead of calling listen().
const env = loadEnv();
const db = await resolveDatabaseAdapter(env);
const app = await buildApp({ env, db });
await app.ready();

export default app;
