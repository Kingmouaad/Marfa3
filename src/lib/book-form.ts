import { getUser } from "@/lib/auth/guards";
import {
  detectBookFormat,
  detectImageType,
  MAX_COVER_BYTES,
  MAX_FILE_BYTES,
  type BookFormat,
} from "@/lib/book-files";
import { bookSchema } from "@/lib/book-schema";
import type { db } from "@/prisma/db";

/** Nobody checks uploads, so a public site can close publishing with PUBLISHING=off. */
export const publishingClosed = process.env.PUBLISHING === "off";
export const CLOSED = "Publishing is closed on this public demo, because nobody checks the files people upload.";

export const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });

const bytes = async (file: File) => new Uint8Array(await file.arrayBuffer());

/** Checks the author and the book form they sent. A Response means refused. */
export async function readBookForm(request: Request) {
  const user = await getUser();
  if (!user) return fail("Sign in first", 401);
  if (!user.isAuthor) return fail("Only authors can publish books", 403);
  if (publishingClosed) return fail(CLOSED, 403);

  // Checked before the body is read, since reading buffers it in memory.
  const length = Number(request.headers.get("content-length"));
  if (!length) return fail("Missing content length", 411);
  if (length > 3 * MAX_FILE_BYTES + MAX_COVER_BYTES + 100_000) {
    return fail("The upload is too large", 413);
  }

  const form = await request.formData().catch(() => null);
  if (!form) return fail("Invalid form");
  const parsed = bookSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid book");
  }

  const isUpload = (v: FormDataEntryValue | null): v is File =>
    v instanceof File && v.size > 0;

  const files = new Map<BookFormat, Uint8Array<ArrayBuffer>>();
  for (const file of form.getAll("files").filter(isUpload)) {
    if (file.size > MAX_FILE_BYTES) return fail(`${file.name} is over 20 MB`);
    const data = await bytes(file);
    const format = detectBookFormat(data);
    if (!format) return fail(`${file.name} is not a PDF, EPUB or text file`);
    if (files.has(format)) return fail(`Choose only one ${format} file`);
    files.set(format, data);
  }

  let cover: { contentType: string; data: Uint8Array<ArrayBuffer> } | undefined;
  const coverFile = form.get("cover");
  if (isUpload(coverFile)) {
    if (coverFile.size > MAX_COVER_BYTES) return fail("The cover is over 2 MB");
    const data = await bytes(coverFile);
    const contentType = detectImageType(data);
    if (!contentType) return fail("The cover must be a PNG, JPEG or WebP image");
    cover = { contentType, data };
  }
  return { userId: user.id, form, book: parsed.data, files, cover };
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Stores uploads, replacing the version of the same format and the old cover. */
export async function saveUploads(
  { orm }: Transaction,
  bookId: string,
  { files, cover }: Pick<Exclude<Awaited<ReturnType<typeof readBookForm>>, Response>, "files" | "cover">,
) {
  // ponytail: files live in Postgres; move to object storage when it gets big
  for (const [format, data] of files) {
    await orm.public.BookFile.where({ bookId, format }).deleteAndCount();
    await orm.public.BookFile.create({ bookId, format, size: data.length, data });
  }
  if (cover) {
    await orm.public.BookCover.where({ bookId }).deleteAndCount();
    await orm.public.BookCover.create({ bookId, ...cover });
  }
}
