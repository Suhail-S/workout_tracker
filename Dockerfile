# ---- build the React client ----
FROM node:24-alpine AS build
WORKDIR /build/client
COPY client/package.json client/package-lock.json* ./
RUN npm install --no-audit --no-fund
COPY client/ ./
RUN npm run build

# ---- runtime: Express API + built client, SQLite on /data ----
FROM node:24-alpine
ENV NODE_ENV=production \
    PORT=8080 \
    DB_PATH=/data/workout.db
RUN apk add --no-cache su-exec
WORKDIR /app
COPY server/package.json server/package-lock.json* ./server/
RUN cd server && npm install --omit=dev --no-audit --no-fund
COPY server/src ./server/src
COPY server/docker-entrypoint.sh /docker-entrypoint.sh
COPY --from=build /build/client/dist ./server/public
RUN chmod +x /docker-entrypoint.sh && mkdir -p /data && chown -R node:node /data /app
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:8080/api/health >/dev/null 2>&1 || exit 1
# Starts as root only to fix ownership of the bind-mounted /data, then runs as "node".
ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["node", "server/src/index.js"]
