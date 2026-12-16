FROM node:24-bookworm-slim
WORKDIR /test
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN npm ci --ignore-scripts --no-audit --no-fund \
    && npx playwright install --with-deps chromium --only-shell \
    && apt-get update && apt-get install -y --no-install-recommends libnss3-tools \
    && rm -rf /var/lib/apt/lists/* && npm cache clean --force
USER node
