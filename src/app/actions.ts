"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuthor, requireUser } from "@/lib/auth/guards";
import { reviewSchema, shelfStateSchema, starsSchema } from "@/lib/book-schema";
import { db } from "@/prisma/db";

// Every export here is a public endpoint: check the user first, and only ever
// touch rows that belong to them.

const refresh = () => revalidatePath("/", "layout");

export async function setShelf(bookId: string, form: FormData) {
  const { id: userId } = await requireUser();
  const state = form.get("state");
  if (state === "remove") {
    await db.orm.public.ShelfEntry.where({ userId, bookId }).deleteAndCount();
  } else {
    const parsed = shelfStateSchema.parse(state);
    const finishedAt = parsed === "read" ? new Date().toISOString() : null;
    await db.orm.public.ShelfEntry.upsert({
      create: { userId, bookId, state: parsed, finishedAt },
      update: { state: parsed, finishedAt },
    });
  }
  refresh();
}

/** One review per reader and book: posting again replaces it. */
async function upsertReview(
  bookId: string,
  data: { stars: number; body?: string; spoiler?: boolean },
) {
  const { id: userId } = await requireUser();
  await db.orm.public.Review.upsert({
    create: { userId, bookId, body: "", ...data },
    update: data,
    conflictOn: { userId, bookId },
  });
  // Someone with an opinion has read it, unless their shelf says otherwise.
  await db.orm.public.ShelfEntry.createAndCount(
    [{ userId, bookId, state: "read", finishedAt: new Date().toISOString() }],
    { onConflict: "skip" },
  );
  refresh();
}

export async function saveReview(bookId: string, form: FormData) {
  await upsertReview(
    bookId,
    reviewSchema.parse({
      stars: form.get("stars"),
      body: form.get("body"),
      spoiler: form.get("spoiler"),
    }),
  );
}

export async function rateBook(bookId: string, form: FormData) {
  await upsertReview(bookId, { stars: starsSchema.parse(form.get("stars")) });
}

export async function deleteReview(id: string) {
  const { id: userId } = await requireUser();
  await db.orm.public.Review.where({ id, userId }).deleteAndCount();
  refresh();
}

/** Takes its files, shelf entries, ratings and reviews with it. */
export async function deleteBook(id: string) {
  const { id: publisherId } = await requireAuthor();
  await db.orm.public.Book.where({ id, publisherId }).deleteAndCount();
  refresh();
  redirect("/dashboard");
}

export async function toggleBookLike(bookId: string) {
  const { id: userId } = await requireUser();
  const likes = db.orm.public.BookLike;
  if (!(await likes.where({ userId, bookId }).deleteAndCount())) {
    await likes.createAndCount([{ userId, bookId }], { onConflict: "skip" });
  }
  refresh();
}

export async function toggleReviewLike(reviewId: string) {
  const { id: userId } = await requireUser();
  const likes = db.orm.public.ReviewLike;
  if (!(await likes.where({ userId, reviewId }).deleteAndCount())) {
    await likes.createAndCount([{ userId, reviewId }], { onConflict: "skip" });
  }
  refresh();
}
