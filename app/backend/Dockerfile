FROM node:20-alpine

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile --prod

COPY dist/ ./dist/
COPY ../agent/ /app/agent/
COPY ../engine/ /app/engine/
COPY ../config/ /app/config/

EXPOSE 3000

CMD ["node", "dist/main.js"]
