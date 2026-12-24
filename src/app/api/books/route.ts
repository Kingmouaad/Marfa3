import { fail, readBookForm, saveUploads } from "@/lib/book-form";
import { db } from "@/prisma/db";

/** Publish a book. A route and not a server action, whose bodies cap at 1 MB. */
export async function POST(request: Request) {
  const input = await readBookForm(request);
  if (input instanceof Response) return input;
  if (!input.files.size) return fail("Add at least one book file");

  const id = await db.transaction(async (tx) => {
    const book = await tx.orm.public.Book.create({
      ...input.book,
      publisherId: input.userId,
    });
    await saveUploads(tx, book.id, input);
    return book.id;
  });
  return Response.json({ id }, { status: 201 });
}
