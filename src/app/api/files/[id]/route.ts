import { getUser } from "@/lib/auth/guards";
import { CONTENT_TYPES, READABLE } from "@/lib/book-files";
import { db } from "@/prisma/db";

/** Downloads a book file, or shows it in the reader with `?view=1`. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getUser())) return new Response("Sign in first", { status: 401 });
  const { id } = await params;
  const file = await db.orm.public.BookFile.where({ id })
    .include("book", (b) => b.select("name"))
    .first();
  if (!file) return new Response("Not found", { status: 404 });

  const inline =
    new URL(request.url).searchParams.has("view") &&
    READABLE.includes(file.format);
  const name = encodeURIComponent(
    `${file.book?.name ?? "book"}.${file.format}`,
  ).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`);
  // A stream, because Vercel refuses other answers over 4.5 MB.
  return new Response(new Blob([new Uint8Array(file.data)]).stream(), {
    headers: {
      "Content-Type": CONTENT_TYPES[file.format],
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
      "Content-Security-Policy": "frame-ancestors 'self'",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
