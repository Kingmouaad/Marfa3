import { or } from "@prisma/orm-postgres/orm-client";
import { escapeLike } from "@/lib/auth/prisma8-adapter";
import type { Category } from "@/lib/book-schema";
import { db } from "@/prisma/db";

const cards = () =>
  db.orm.public.Book.select("id", "name", "writer", "category")
    .include("cover", (c) => c.select("bookId"))
    .include("shelves", (s) => s.count());

export type BookCardData = Awaited<ReturnType<typeof searchBooks>>[number];

export async function searchBooks(q: string, category?: Category) {
  let query = cards();
  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    query = query.where((b) => or(b.name.ilike(pattern), b.writer.ilike(pattern)));
  }
  if (category) query = query.where({ category });
  // ponytail: first 60 matches, add pagination when the catalogue outgrows it
  return query.orderBy((b) => b.createdAt.desc()).limit(60).all();
}

/** Books on the most shelves, optionally counting only recent additions. */
export async function popularBooks(limit: number, sinceDays?: number) {
  const since = new Date(
    sinceDays ? Date.now() - sinceDays * 86_400_000 : 0,
  ).toISOString();
  const ranked = await db.runtime().query(
    db.raw.sql`
      SELECT s."bookId" AS id
      FROM shelf_entry s
      WHERE s."addedAt" >= ${since}::text::timestamptz
      GROUP BY s."bookId"
      ORDER BY count(*) DESC, max(s."addedAt") DESC
      LIMIT ${String(limit)}::text::int`
      .returnsRow({ id: "pg/text@1" })
      .build(),
  );
  const ids = ranked.map((r) => r.id);
  if (!ids.length) return [];
  const books = await cards().where((b) => b.id.in(ids)).all();
  return books.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

export function publishedBy(publisherId: string) {
  return cards().where({ publisherId }).orderBy((b) => b.createdAt.desc()).all();
}

export function getBook(id: string) {
  return db.orm.public.Book.where({ id })
    .include("cover", (c) => c.select("bookId"))
    .include("files", (f) => f.select("id", "format", "size"))
    .include("shelves", (s) => s.count())
    .include("likes", (l) => l.count())
    .first();
}

export function getShelf(userId: string) {
  return db.orm.public.ShelfEntry.where({ userId })
    .include("book", (b) =>
      b.select("id", "name", "writer", "category").include("cover", (c) => c.select("bookId")),
    )
    .orderBy((s) => s.addedAt.desc())
    .all();
}

export async function getShelfState(userId: string, bookId: string) {
  const entry = await db.orm.public.ShelfEntry.where({ userId, bookId }).first();
  return entry?.state;
}

export async function likesBook(userId: string, bookId: string) {
  return !!(await db.orm.public.BookLike.where({ userId, bookId }).first());
}

export type ReviewData = Awaited<ReturnType<typeof getReviews>>[number];

/** Newest reviews first. `viewerId` marks the ones that person liked. */
export async function getReviews(
  viewerId: string | undefined,
  filter: { bookId?: string; userId?: string } = {},
  limit = 50, // ponytail: newest 50, add paging when the feed needs history
) {
  const reviews = await db.orm.public.Review.where(filter)
    .include("user", (u) => u.select("name"))
    .include("book", (b) => b.select("id", "name", "writer"))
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
    likedByViewer: liked.has(r.id),
    mine: r.userId === viewerId,
  }));
}
