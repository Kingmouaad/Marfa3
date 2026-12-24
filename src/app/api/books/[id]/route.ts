import { fail, readBookForm, saveUploads } from "@/lib/book-form";
import { db } from "@/prisma/db";

/** Change a book. Only the author who published it can. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const input = await readBookForm(request);
  if (input instanceof Response) return input;
  const { id } = await params;
  const mine = { id, publisherId: input.userId };
  const book = await db.orm.public.Book.where(mine)
    .include("files", (f) => f.select("format"))
    .first();
  if (!book) return fail("This is not one of your books", 404);

  const removed = book.files
    .map((f) => f.format)
    .filter((f) => input.form.getAll("remove").includes(f) && !input.files.has(f));
  if (removed.length && removed.length === book.files.length && !input.files.size) {
    return fail("Keep at least one book file, or delete the book");
  }

  await db.transaction(async (tx) => {
    await tx.orm.public.Book.where(mine).updateAndCount(input.book);
    for (const format of removed) {
      await tx.orm.public.BookFile.where({ bookId: id, format }).deleteAndCount();
    }
    if (input.form.has("removeCover")) {
      await tx.orm.public.BookCover.where({ bookId: id }).deleteAndCount();
    }
    await saveUploads(tx, id, input);
  });
  return Response.json({ id });
}
