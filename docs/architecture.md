# Architecture

## What the app is

A web app where people create an account, sign in, see a page only they can open, and sign out. There are no product features beyond that yet: the repository is a foundation of authentication, database and deployment.

| Part | Choice |
|---|---|
| Pages and server | Next.js 16 (App Router), React 19 |
| Authentication | Better Auth, email and password |
| Database | PostgreSQL, through Prisma 8 |
| Deployment | Prisma Composer to Prisma Compute |

One Next.js process serves both the pages and the auth API. There is no separate backend.

## How a request flows

**Signing up**

1. The form in `src/app/(auth)/sign-up/page.tsx` checks the input with the Zod schema in `lib/auth/schema.ts`.
2. `lib/auth/client.ts` posts to `/api/auth/sign-up/email`, handled by `app/api/auth/[...all]/route.ts`.
3. Better Auth (`lib/auth/server.ts`) validates again, hashes the password with scrypt and calls the adapter.
4. The adapter turns those calls into Prisma 8 queries and writes the user, account and session in one transaction.
5. The browser gets a signed, HTTP-only session cookie and moves to `/dashboard`.

**Opening `/dashboard`**

The page runs on the server. It reads the cookie, looks the session up in the database, and redirects to `/sign-in` before sending any HTML if there is no valid session.

## Data model

Defined in `src/prisma/contract.prisma`. These are the four tables Better Auth expects.

| Table | Holds |
|---|---|
| `user` | Identity: name, unique email, verified flag |
| `account` | One way of signing in. The password hash is here, not on `user` |
| `session` | One signed-in browser: unique token, expiry, IP address, user agent |
| `verification` | Short-lived codes, for email verification or password reset. Not used yet |

Deleting a user deletes their accounts and sessions (`onDelete: Cascade`). Keeping passwords in `account` means a user can later add Google sign-in without changing `user`.

New product tables go in the same file and refer to `User.id`.

## Key decisions

### 1. Sessions live in the database

The cookie carries a signed token; the session itself is a row. Signing out or deleting the row ends access immediately, which a self-contained JWT cannot do. The cost is a database read on each protected page. Sessions last 7 days and are extended while in use (Better Auth defaults).

### 2. We maintain our own Prisma 8 adapter

`lib/auth/prisma8-adapter.ts` exists because Better Auth's Prisma adapter supports Prisma 5 to 7 only. This is the riskiest code in the app, since every login passes through it. Three things in it matter:

- **Dates.** Timestamp columns are read as strings, so the adapter declares `supportsDates: false` and Better Auth converts them. An earlier version skipped this and expired sessions were accepted.
- **Transactions.** Sign-up writes several rows, and a failure part-way must not leave a user who cannot sign in.
- **Empty filters.** Better Auth uses an empty `where` to mean every row, and the adapter honours that for deletes too.

Run `npm run auth:verify` after changing it or upgrading Prisma or Better Auth. If Better Auth ships Prisma 8 support, replace this file with theirs. Background: [auth-adapter-review.md](auth-adapter-review.md).

### 3. Access is checked in each page, not in middleware

`/dashboard` calls `getSession` itself, so the check sits beside the data it protects and always consults the database. **Every new private page, route handler and server action needs its own check.** Nothing protects them automatically.

### 4. Input is validated twice

The Zod schemas run in the browser for quick error messages. They are not a security boundary: anyone can call the API directly, and Better Auth validates there. Keep the two password minimums (8 characters) in step.

### 5. One place knows where configuration comes from

| Value | Under Composer | Anywhere else |
|---|---|---|
| Database | `service.load()` | `DATABASE_URL` |
| Auth secret | `service.input()`, generated on first deploy | `BETTER_AUTH_SECRET` |
| Public URL | `service.origin()` | `BETTER_AUTH_URL` |

`src/prisma/db.ts` and `src/lib/auth/server.ts` try Composer first and fall back to environment variables. In production Better Auth refuses to run without a secret, so a missing one is an error and not a silent weakness.

The secret signs the session cookies. Changing it signs everyone out.

### 6. The schema is a contract with committed migrations

`contract.prisma` is the source; `contract.json` and `contract.d.ts` are generated from it and committed so types always match the code. Deploys only replay files in `migrations/`. They never work out schema changes on the spot, so what reaches production is what was reviewed.

`DIRECT_URL` is used for migrations and `DATABASE_URL` by the app, because hosts such as Neon give a pooled address that suits many short queries but not schema changes.

### 7. Prisma 8 is a release candidate

`@prisma/orm-postgres`, `prisma` and `alchemy` are pre-release and pinned to exact versions, as are the `effect` overrides that Composer needs. `.npmrc` sets `legacy-peer-deps` because Better Auth declares support only up to Prisma 7. Upgrade these together and deliberately, using the notes in `.cursor/skills/prisma-8/upgrading`.

## Known limits

- Email addresses are not verified, and there is no password reset. Both need an email provider.
- Better Auth's rate limiting is on in production but counts in memory, so each instance counts separately and a restart resets it. Use database storage before running several instances.
- `docs/prisma-8.md` is Prisma's general introduction, not specific to this app.
