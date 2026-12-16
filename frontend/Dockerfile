FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace frontend --include-workspace-root --ignore-scripts
COPY frontend/index.html frontend/tsconfig.json frontend/vite.config.ts frontend/
COPY frontend/src frontend/src
RUN npm run build -w frontend

FROM alpine:3.25
RUN apk add --no-cache nginx gettext-envsubst
COPY --from=build /app/frontend/dist /srv
COPY frontend/nginx.conf.template /etc/nginx/pme.template
ENV KEYCLOAK_URL=https://auth.epouvante.test API_UPSTREAM=api:3000
USER 1000:1000
EXPOSE 8080
CMD ["sh", "-ec", "envsubst '$KEYCLOAK_URL $API_UPSTREAM' < /etc/nginx/pme.template > /tmp/nginx.conf; exec nginx -c /tmp/nginx.conf -g 'daemon off;'"]
