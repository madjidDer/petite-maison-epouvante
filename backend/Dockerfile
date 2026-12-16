FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend --include-workspace-root --ignore-scripts
COPY backend/tsconfig.json backend/
COPY backend/src backend/src
RUN npm run build -w backend

FROM node:24-alpine3.25 AS dependencies
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend --omit=dev --ignore-scripts && npm cache clean --force

FROM alpine:3.25
RUN apk add --no-cache libstdc++ ca-certificates
WORKDIR /app
COPY --from=dependencies /usr/local/bin/node /usr/local/bin/node
COPY --from=dependencies /app /app
COPY --from=build /app/backend/dist backend/dist
COPY backend/migrations backend/migrations
USER 1000:1000
CMD ["node", "backend/dist/main.js"]
