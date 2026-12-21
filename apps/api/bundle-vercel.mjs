import { build } from 'esbuild';

await build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: 'dist/vercel.mjs',
  external: [
    'fastify',
    '@fastify/*',
    '@node-rs/argon2',
    'dotenv',
    'drizzle-orm',
    'jose',
    'pg',
    'zod',
  ],
});
