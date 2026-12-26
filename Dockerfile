# syntax=docker/dockerfile:1
# The app on its own server (docs/DEPLOY-VPS.md). Cloudflare Workers does not use this file.
FROM oven/bun:1.4.5 AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY web/package.json web/
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build:assets && bun run build:share && bun build src/server/main.ts --target bun --minify-syntax --outfile dist/server.js

FROM oven/bun:1.4.5-slim
WORKDIR /app
ENV NODE_ENV=production APP_ROOT=/app DATA_DIR=/data PORT=3000
COPY --from=build /app/dist/server.js ./
COPY --from=build /app/public ./public
COPY --from=build /app/dist/share ./share
COPY --from=build /app/drizzle ./drizzle
RUN mkdir /data && chown bun:bun /data
USER bun
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["bun", "-e", "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["bun", "server.js"]
