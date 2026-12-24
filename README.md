# mrfa3

Next.js 16 app with email/password auth (Better Auth) stored in PostgreSQL through Prisma 8, deployable with Prisma Composer.

How it works and why: [docs/architecture.md](docs/architecture.md).

## Run locally

Needs Node 22+ and PostgreSQL 15+.

```bash
npm ci
cp .env.example .env      # then fill in the values
npm run db:init           # once, on an empty database
npm run dev
```

No Postgres at hand? Start one with Docker and point both `DATABASE_URL` and `DIRECT_URL` at `postgresql://postgres:postgres@localhost:5432/postgres`:

```bash
docker run -d --name marfa3-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16-alpine
```

On macOS and Linux, `npm run dev:composer` instead builds the app and runs it with a local database managed by Composer. Composer's local mode does not support Windows yet.

## Layout

```
src/app/                 pages and the /api/auth route
  (auth)/                sign-in and sign-up (the folder name is not in the URL)
  dashboard/             signed-in page
src/lib/auth/
  server.ts              Better Auth instance (server only)
  client.ts              browser client
  schema.ts              form validation
  prisma8-adapter.ts     Better Auth <-> Prisma 8
src/prisma/
  contract.prisma        data model, the file you edit
  contract.json, .d.ts   generated from it, committed
  db.ts                  database client
migrations/              committed schema history, replayed on deploy
scripts/                 end-to-end checks
module.ts, service.ts    what gets deployed (Composer)
```

## Change the data model

1. Edit `src/prisma/contract.prisma`.
2. `npm run contract:emit`
3. `npm run migration:plan -- --name <what-changed>`
4. `npm run migrate`, then commit `src/prisma` and `migrations` together.

Deploys only replay committed migrations, so skipping step 3 makes the deploy fail.

## Check

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run auth:verify       # needs DATABASE_URL and db:init; removes the rows it creates
npm run app:verify        # same, and boots the last build to walk the login flow
```

## Deploy

```bash
npm run deploy            # needs PRISMA_SERVICE_TOKEN and PRISMA_WORKSPACE_ID
```

This provisions the database, applies migrations and deploys the app. The auth secret is generated on the first deploy. When hosting anywhere else, set `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` yourself.
