# Architecture

## What the app is

Marfa3 lets people organise the books they read, read or download them, and share reviews. There are two actors:

- **Readers** search for books, put them on a shelf (want to read, reading, half read, finished), read them in the app, download them, like, rate and review them.
- **Authors** can do all of that and also publish books, and later edit or delete their own. Each person chooses reader or author when they register, and the choice is final.

| Part | Choice |
|---|---|
| Pages and server | Next.js 16 (App Router), React 19 |
| Authentication | Better Auth, email and password |
| Database | PostgreSQL, through Prisma 8 |
| Deployment | The public site runs on Vercel with a Neon database. Prisma Composer to Prisma Compute also works |

One Next.js process serves both the pages and the auth API. There is no separate backend.

## Pages

| Route | Shows | Who |
|---|---|---|
| `/` | Trending books, latest reviews, categories, highest rated, and suggestions once you have a shelf | everyone |
| `/search` | Books by name or writer, filtered by category, rating, year and language | everyone |
| `/trending` | Most shelved this week, this month or ever | everyone |
| `/feed` | Everyone's reviews, newest first | everyone |
| `/books/[id]` | One book, its rating, reviews, files and similar books | everyone |
| `/books/[id]/read` | The book itself | signed in |
| `/dashboard` | Shelf counts, current books, published books | signed in |
| `/tracking` | Your shelves | signed in |
| `/comments` | Reviews you wrote | signed in |
| `/profile` | Your details, numbers, shelves and latest reviews | signed in |
| `/year` | Your year: books finished, favourite categories, ratings given | signed in |
| `/publish` | Upload a book | authors |
| `/books/[id]/edit` | Change or delete a book | the author who published it |
| `/auth/login`, `/auth/register` | Sign in, sign up | everyone |

Reads happen in the page through `src/lib/books.ts`. Changes go through the server actions in `src/app/actions.ts`, except uploads, which use `POST /api/books` for a new book and `PATCH /api/books/[id]` for a change. Files come from `/api/files/[id]` and covers from `/api/covers/[bookId]`.

## How a request flows

**Signing up**

1. The form in `src/app/auth/register/page.tsx` checks the input with the Zod schema in `lib/auth/schema.ts`.
2. `lib/auth/client.ts` posts to `/api/auth/sign-up/email`, handled by `app/api/auth/[...all]/route.ts`.
3. Better Auth (`lib/auth/server.ts`) validates again, hashes the password with scrypt and calls the adapter.
4. The adapter turns those calls into Prisma 8 queries and writes the user, account and session in one transaction.
5. The browser gets a signed, HTTP-only session cookie and moves to `/dashboard`.

**Opening `/dashboard`**

The page runs on the server. It reads the cookie, looks the session up in the database, and redirects to `/auth/login` before sending any HTML if there is no valid session.

## Data model

Defined in `src/prisma/contract.prisma`. The first four tables are the ones Better Auth expects.

| Table | Holds |
|---|---|
| `user` | Identity: name, unique email, verified flag, and `isAuthor` |
| `account` | One way of signing in. The password hash is here, not on `user` |
| `session` | One signed-in browser: unique token, expiry, IP address, user agent |
| `verification` | Short-lived codes, for email verification or password reset. Not used yet |
| `book` | Name, writer, description, category, language, year and who published it |
| `book_file` | One downloadable version of a book: PDF, EPUB or text, at most one of each |
| `book_cover` | The cover image, if any |
| `shelf_entry` | A book on someone's shelf, with its state and when it was finished |
| `review` | One per person and book: stars, words, or both, and whether it gives the story away |
| `book_like`, `review_like` | Who liked what |

Deleting a user deletes everything they own (`onDelete: Cascade`), including the books they published and other people's reviews of those books. Keeping passwords in `account` means a user can later add Google sign-in without changing `user`.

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

`lib/auth/guards.ts` has two redirect helpers. `requireUser()` sends visitors to `/auth/login`, and `requireAuthor()` sends readers to `/dashboard`. Pages and actions call them first, so the check sits beside the data it protects and always consults the database. **Every new private page, route handler and server action needs its own check.** Nothing protects them automatically.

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

### 8. A shelf is a row per book, not a table per user

The first sketch had one `Shelf` per user holding many books. The reading state belongs to one person and one book, so `shelf_entry` links the two directly and carries the state. Its key is the pair, so a book cannot be on the same person's shelf twice.

### 9. Book files are stored in Postgres

Files sit in their own tables, so listing books never loads them, and they are saved in the same transaction as the book. There is no second service to run or pay for, and a book can never exist without its files. The cost is database size: at 20 MB a file, a free database fills after a few dozen large books. Move the bytes to object storage before then. Only `lib/book-form.ts`, `api/files` and `api/covers` would change.

### 10. Uploads are judged by content

Files are served from our own address, so a disguised web page could act as the visitor. `lib/book-files.ts` works out the type from the bytes, ignores the claimed name and type, and refuses anything else. Responses also tell browsers not to guess the type.

### 11. Text is typeset by us, PDF by PDF.js

Plain text books are split into headings, paragraphs and verse by `lib/book-text.ts` and shown as a normal page, with adjustable text size, a progress line and the last position remembered in that browser. PDF opens in `pdf-reader.tsx`, built on PDF.js, because phones often cannot show a PDF inside a page and browsers do not let us change its colours. It hides the rest of the site and keeps one small bar: page, zoom, page colour, full screen. Page, zoom and colour are remembered in that browser. The colour is laid over the page with CSS blending, so changing it never redraws the PDF. `scripts/copy-pdfjs.mjs` copies the files PDF.js loads while running into `public/pdfjs` before every dev start and build. EPUB would need a reader library, so it is download only.

### 12. One query lists books

Every list of books, from the home page to a shelf, is `findBooks()` in `lib/books.ts` with different options. Ratings, shelf counts and the visitor's own shelf state are worked out in that one place, so a number cannot differ between pages. It is raw SQL because it joins and counts across several tables at once.

### 13. A rating is a review without words

Stars and text share the `review` row, so a person has one opinion per book and adding words later keeps the stars. The feed shows only rows with words. Rating a book that is not on your shelves puts it on Finished.

### 14. Covers are drawn, not required

Most uploads have no cover, and grey placeholders made the site look unfinished. `book-cover.tsx` typesets the title on a colour chosen from the book's name, so a book always looks the same. An uploaded image replaces it.

## Known limits

- Nobody moderates uploads or reviews. Set `PUBLISHING=off` to close uploads on a public site.
- Vercel refuses requests over 4.5 MB, so large uploads need another host or object storage. Downloads are streamed, which has no such limit.
- Browsers keep a cover for a day, so readers can see the old one that long after an author replaces it.
- The feed shows the newest 50 reviews, without paging. Search shows 20 books a page.
- The PDF reader downloads the whole file before showing the first page, and has no search inside the book.
- Email addresses are not verified, and there is no password reset. Both need an email provider.
- Better Auth's rate limiting is on in production but counts in memory, so each instance counts separately and a restart resets it. Use database storage before running several instances.
- `docs/prisma-8.md` is Prisma's general introduction, not specific to this app.
