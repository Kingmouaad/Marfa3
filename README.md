# Marfa3

Keep shelves of the books you read, read or download them, and share reviews. Authors can publish their own.

Built with Next.js 16, Better Auth, Prisma 8 and PostgreSQL, deployable with Prisma Composer.

Live at <https://marfa3.benmaltimouaad.com>, with twenty public domain books. Publishing is closed there (`PUBLISHING=off`), because nobody checks uploads.

How it works and why: [docs/architecture.md](docs/architecture.md).

## Run locally

Needs Node 22+ and PostgreSQL 15+.

```bash
npm ci
cp .env.example .env      # then fill in the values
npm run db:init           # once, on an empty database
npm run db:seed           # optional: 20 classic books to start with
npm run db:import-classics   # optional: scanned PDFs and old covers for the seeded books, about 250 MB
npm run db:import-ameri   # optional: Dr. Sami Ameri's books, about 140 MB
npm run dev
```

The seed downloads its books from Project Gutenberg. On a local database it also adds demo readers, shelves and reviews: sign in as `reader@example.com` or `author@example.com` with the password `marfa3-demo`. On any other database it adds only the books, published by a "Marfa3 Library" user that nobody can sign in as; deleting that user removes them.

`db:import-classics` takes its scans from the [Internet Archive](https://archive.org). Together the two imports need about 420 MB of database.

`db:import-ameri` copies the catalogue of <https://almobadarah.com/publications>, with the PDF where the site offers one. The site reserves all rights, so ask for permission before making a public copy.

No Postgres at hand? Start one with Docker and point both `DATABASE_URL` and `DIRECT_URL` at `postgresql://postgres:postgres@localhost:5432/postgres`:

```bash
docker run -d --name marfa3-pg -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:5432:5432 -v marfa3-data:/var/lib/postgresql/data postgres:16-alpine
```

On macOS and Linux, `npm run dev:composer` instead builds the app and runs it with a local database managed by Composer. Composer's local mode does not support Windows yet.

## Layout

```
src/app/
  globals.css            the whole look: colours, type, covers, layout
  (main)/                pages with the navbar (the folder name is not in the URL)
  auth/                  login and register
  api/                   auth, book upload, book files and covers
  actions.ts             shelf, rating, review and like changes
src/components/          pieces shared between pages
src/lib/books.ts         every book, shelf and review query
src/lib/book-form.ts     checks and stores what authors send
src/lib/book-files.ts    which uploads are accepted
src/lib/book-text.ts     turns a plain text book into headings and paragraphs
src/lib/looks.ts         cover and avatar colours
src/lib/auth/
  guards.ts              requireUser and requireAuthor
  server.ts              Better Auth instance (server only)
  client.ts              browser client
  schema.ts              form validation
  prisma8-adapter.ts     Better Auth <-> Prisma 8
src/prisma/
  contract.prisma        data model, the file you edit
  contract.json, .d.ts   generated from it, committed
  db.ts                  database client
migrations/              committed schema history, replayed on deploy
scripts/                 sample data and end-to-end checks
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
npm run app:verify        # same, and boots the last build to walk every flow
```

## Deploy

```bash
npm run deploy            # needs PRISMA_SERVICE_TOKEN and PRISMA_WORKSPACE_ID
```

This provisions the database, applies migrations and deploys the app. The auth secret is generated on the first deploy. When hosting anywhere else, set `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` yourself.
