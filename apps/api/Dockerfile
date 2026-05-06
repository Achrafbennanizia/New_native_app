# Build from monorepo root:
#   docker build -f apps/api/Dockerfile .
#
# Fly deploy from repo root (context must be monorepo root for COPY + turbo prune):
#   flyctl deploy . --remote-only --config apps/api/fly.toml

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS base
RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS prepare
RUN npm install -g turbo@^2
COPY . .
RUN turbo prune api --docker

FROM base AS builder
COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/package-lock.json ./package-lock.json
RUN npm ci
COPY --from=prepare /app/out/full/ .
ENV DATABASE_URL="postgresql://unused:unused@127.0.0.1:5432/unused"
RUN npx turbo run build --filter=api
RUN npm prune --omit=dev

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app .

ENV PORT=8080
EXPOSE 8080

CMD ["sh", "-c", "npx prisma migrate deploy --schema packages/db/schema.prisma && node apps/api/dist/index.js"]
