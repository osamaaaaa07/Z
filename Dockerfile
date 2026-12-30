FROM node:24-bookworm-slim AS web
WORKDIR /app/Z_frontend
COPY Z_frontend/package*.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY Z_frontend/index.html Z_frontend/vite.config.js ./
COPY Z_frontend/public ./public
COPY Z_frontend/src ./src
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app/Z_backend/server
COPY Z_backend/server/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY Z_backend/server/src ./src
COPY --from=web /app/Z_frontend/dist /app/Z_frontend/dist
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node", "src/server.js"]
