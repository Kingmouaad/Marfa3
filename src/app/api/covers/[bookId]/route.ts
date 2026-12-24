import { db } from "@/prisma/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await params;
  const cover = await db.orm.public.BookCover.where({ bookId }).first();
  if (!cover) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(cover.data), {
    headers: {
      "Content-Type": cover.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
