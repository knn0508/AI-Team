# syntax=docker/dockerfile:1
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

RUN npm install --no-audit --no-fund

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
COPY infra/migrations ./infra/migrations

RUN npm --workspace @eduquest/shared run build && npm --workspace @eduquest/api run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

USER node

COPY --chown=node:node --from=builder /app/package.json ./package.json
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/packages/shared ./packages/shared
COPY --chown=node:node --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --chown=node:node --from=builder /app/apps/api/dist ./apps/api/dist
COPY --chown=node:node --from=builder /app/infra/migrations ./infra/migrations

EXPOSE 4000
CMD ["node", "apps/api/dist/server.js"]
