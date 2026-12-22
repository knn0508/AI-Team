import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './build-app.js';
import { loadEnv } from './config/env.js';
import { createPgPoolAdapter } from './db/client.js';

// Vercel serverless entrypoint: lazily initialize Fastify once per cold start
// and expose a standard Node (req, res) handler function.
// Never import cli-migrate.ts / @electric-sql/pglite in production serverless runtime.
let appPromise: Promise<FastifyInstance> | null = null;

function getApp(): Promise<FastifyInstance> {
  if (!appPromise) {
    appPromise = (async () => {
      const env = loadEnv();
      if (!env.DATABASE_URL) {
        throw new Error(
          'DATABASE_URL təyin edilməyib. Vercel Environment Variables bölməsində əlavə edin.'
        );
      }

      const db = createPgPoolAdapter(env.DATABASE_URL);
      const app = await buildApp({ env, db });
      await app.ready();
      return app;
    })().catch((err: unknown) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const app = await getApp();
  app.server.emit('request', req, res);
}
