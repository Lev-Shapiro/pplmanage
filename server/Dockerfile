FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY . .

# prisma.config.ts resolves env('DATABASE_URL') at CLI load; generate never connects.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate \
  && npm run build

EXPOSE 4242

# tsconfig.build.json has no `include`, so prisma/*.ts widens the compile root
# and nest emits dist/src/main.js (the package's start:prod points at the
# non-existent dist/main).
CMD ["sh", "-c", "npx prisma migrate deploy && npm run db:seed && node dist/src/main"]
