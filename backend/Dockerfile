FROM node:22-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm@10

COPY package.json pnpm-lock.yaml .npmrc* ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
RUN npm install -g pnpm@10

COPY package.json pnpm-lock.yaml .npmrc* ./
RUN pnpm install --prod --frozen-lockfile

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/database ./dist/database

EXPOSE 5000

USER node

CMD ["node", "dist/server.js"]

