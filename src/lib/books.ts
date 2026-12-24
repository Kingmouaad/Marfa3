import { escapeLike } from "@/lib/auth/prisma8-adapter";
import type { Category, ShelfState } from "@/lib/book-schema";
import { db } from "@/prisma/db";

type Find = {
  q?: string;
  ids?: string[];
  categories?: Category[];
  language?: string;
  century?: number;
  minStars?: number;
  publisherId?: string;
  /** Leave this book out. */
  exclude?: string;
  /** Whose shelf state to show on each book. */
  viewerId?: string;
  /** `mine`: only books on the viewer's shelf. `new`: unshelved ones in categories they shelve. */
  shelf?: "mine" | "new";
  /** Only books shelved in this many days, counting only those shelvings. */
  shelvedInDays?: number;
  sort?: "newest" | "popular" | "rating" | "year" | "title" | "shelved";
  limit?: number;
  offset?: number;
};

export type BookCardData = Awaited<ReturnType<typeof findBooks>>[number];

/** Every list of books in the app. An empty string means "no filter" in the SQL. */
export async function findBooks(find: Find) {
  const q = find.q ? `%${escapeLike(find.q)}%` : "";
  const ids = find.ids?.join() ?? "";
  const categories = find.categories?.join() ?? "";
  const language = find.language ?? "";
  const century = String(find.century ?? "");
  const minStars = String(find.minStars ?? "");
  const publisher = find.publisherId ?? "";
  const exclude = find.exclude ?? "";
  const viewer = find.viewerId ?? "";
  const shelf = find.shelf ?? "";
  const recent = find.shelvedInDays ? "yes" : "";
  const since = new Date(
    find.shelvedInDays ? Date.now() - find.shelvedInDays * 86_400_000 : 0,
  ).toISOString();
  const sort = find.sort ?? "newest";

  const rows = await db.runtime().query(
    db.raw.sql`
      SELECT b.id, b.name, b.writer, b.category,
        coalesce(b.year::text, '') AS year,
        (EXISTS (SELECT 1 FROM book_cover c WHERE c."bookId" = b.id))::text AS cover,
        s.n::text AS shelves,
        coalesce(round(r.average, 1)::text, '') AS rating,
        r.n::text AS ratings,
        coalesce(v.state, '') AS shelf,
        (count(*) OVER ())::text AS total
      FROM book b
      CROSS JOIN LATERAL (
        SELECT count(*) AS n FROM shelf_entry
        WHERE "bookId" = b.id AND "addedAt" >= ${since}::text::timestamptz
      ) s
      CROSS JOIN LATERAL (
        SELECT avg(stars) AS average, count(stars) AS n FROM review WHERE "bookId" = b.id
      ) r
      LEFT JOIN shelf_entry v ON v."bookId" = b.id AND v."userId" = ${viewer}::text
      WHERE (${q}::text = '' OR b.name ILIKE ${q}::text OR b.writer ILIKE ${q}::text)
        AND (${ids}::text = '' OR b.id = ANY (string_to_array(${ids}::text, ',')))
        AND (${categories}::text = '' OR b.category = ANY (string_to_array(${categories}::text, ',')))
        AND (${language}::text = '' OR b.language = ${language}::text)
        AND (${century}::text = '' OR b.year / 100 = nullif(${century}::text, '')::int)
        AND (${minStars}::text = '' OR r.average >= nullif(${minStars}::text, '')::int)
        AND (${publisher}::text = '' OR b."publisherId" = ${publisher}::text)
        AND b.id <> ${exclude}::text
        AND (${recent}::text = '' OR s.n > 0)
        AND (${shelf}::text <> 'mine' OR v.state IS NOT NULL)
        AND (${shelf}::text <> 'new' OR (v.state IS NULL AND b.category IN (
          SELECT o.category FROM shelf_entry e JOIN book o ON o.id = e."bookId"
          WHERE e."userId" = ${viewer}::text
        )))
      ORDER BY
        CASE WHEN ${sort}::text = 'popular' THEN s.n END DESC NULLS LAST,
        CASE WHEN ${sort}::text IN ('popular', 'rating') THEN r.average END DESC NULLS LAST,
        CASE WHEN ${sort}::text = 'year' THEN b.year END DESC NULLS LAST,
        CASE WHEN ${sort}::text = 'title' THEN lower(b.name) END,
        CASE WHEN ${sort}::text = 'shelved' THEN v."addedAt" END DESC NULLS LAST,
        b."createdAt" DESC, b.id
      LIMIT ${String(find.limit ?? 24)}::text::int
      OFFSET ${String(find.offset ?? 0)}::text::int`
      .returnsRow({
        id: "pg/text@1",
        name: "pg/text@1",
        writer: "pg/text@1",
        category: "pg/text@1",
        year: "pg/text@1",
        cover: "pg/text@1",
        shelves: "pg/text@1",
        rating: "pg/text@1",
        ratings: "pg/text@1",
        shelf: "pg/text@1",
        total: "pg/text@1",
      })
      .build(),
  );
  return rows.map((r) => ({
    ...r,
    category: r.category as Category,
    shelf: r.shelf as ShelfState | "",
    cover: r.cover === "true",
    shelves: Number(r.shelves),
    rating: Number(r.rating), // 0 when nobody rated it
    ratings: Number(r.ratings),
    total: Number(r.total),
  }));
}

// ponytail: loads a whole shelf, page it if someone passes 500 books
export const getShelf = (viewerId: string) =>
  findBooks({ viewerId, shelf: "mine", sort: "shelved", limit: 500 });

export async function categoryCounts() {
  const rows = await db.runtime().query(
    db.raw.sql`SELECT category, count(*)::text AS n FROM book GROUP BY category`
      .returnsRow({ category: "pg/text@1", n: "pg/text@1" })
      .build(),
  );
  return Object.fromEntries(rows.map((r) => [r.category, Number(r.n)]));
}

export function getBook(id: string) {
  return db.orm.public.Book.where({ id })
    .include("files", (f) => f.select("id", "format", "size"))
    .include("likes", (l) => l.count())
    .first();
}

export async function getBookText(bookId: string) {
  const file = await db.orm.public.BookFile.where({ bookId, format: "txt" }).first();
  return file && new TextDecoder().decode(file.data);
}

export async function likesBook(userId: string, bookId: string) {
  return !!(await db.orm.public.BookLike.where({ userId, bookId }).first());
}

/** Someone's rating of a book, with or without words. */
export function getOwnReview(userId: string, bookId: string) {
  return db.orm.public.Review.where({ userId, bookId }).first();
}

export type ReviewData = Awaited<ReturnType<typeof getReviews>>[number];

/** Newest written reviews first. `viewerId` marks the ones that person liked. */
export async function getReviews(
  viewerId: string | undefined,
  filter: { bookId?: string; userId?: string } = {},
  limit = 50, // ponytail: newest 50, add paging when the feed needs history
) {
  const reviews = await db.orm.public.Review.where(filter)
    .where((r) => r.body.neq(""))
    .include("user", (u) => u.select("name"))
    .include("book", (b) =>
      b.select("id", "name", "writer").include("cover", (c) => c.select("bookId")),
    )
    .include("likes", (l) => l.count())
    .orderBy((r) => r.createdAt.desc())
    .limit(limit)
    .all();
  const liked = new Set<string>();
  if (viewerId && reviews.length) {
    const rows = await db.orm.public.ReviewLike.where({ userId: viewerId })
      .where((l) => l.reviewId.in(reviews.map((r) => r.id)))
      .all();
    for (const row of rows) liked.add(row.reviewId);
  }
  return reviews.map((r) => ({
    ...r,
    book: { ...r.book!, cover: r.book!.cover.length > 0 },
    likedByViewer: liked.has(r.id),
    mine: r.userId === viewerId,
  }));
}

/** What someone finished and rated in one calendar year. */
export async function getYear(userId: string, year: number) {
  const inYear = (date: string | null) =>
    !!date && new Date(date).getFullYear() === year;
  const [entries, reviews] = await Promise.all([
    db.orm.public.ShelfEntry.where({ userId, state: "read" })
      .include("book", (b) => b.select("category"))
      .all(),
    db.orm.public.Review.where({ userId }).all(),
  ]);
  return {
    categories: entries
      .filter((e) => inYear(e.finishedAt))
      .map((e) => e.book!.category),
    reviews: reviews.filter((r) => inYear(r.createdAt)),
  };
}
