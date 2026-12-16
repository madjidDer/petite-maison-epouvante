FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace frontend --include-workspace-root --ignore-scripts
COPY frontend/index.html frontend/tsconfig.json frontend/vite.config.ts frontend/
COPY frontend/src frontend/src
RUN npm run build -w frontend

FROM caddy:2-alpine
COPY --from=build /app/frontend/dist /srv
COPY frontend/Caddyfile /etc/caddy/Caddyfile
USER 1000:1000
EXPOSE 8080
