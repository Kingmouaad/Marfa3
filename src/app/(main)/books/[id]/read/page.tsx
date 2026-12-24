import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { READABLE } from "@/lib/book-files";
import { getBook } from "@/lib/books";

export const metadata: Metadata = { title: "Read" };

export default async function ReadPage({ params }: PageProps<"/books/[id]/read">) {
  await requireUser();
  const book = await getBook((await params).id);
  const file = READABLE.map((format) =>
    book?.files.find((f) => f.format === format),
  ).find(Boolean);
  if (!book || !file) notFound();

  return (
    <div className="reader">
      <div className="section-head">
        <h1>{book.name}</h1>
        <div className="row">
          <Link href={`/books/${book.id}`}>Back to book</Link>
          {/* Phones often cannot show a PDF inside a page. */}
          <a href={`/api/files/${file.id}?view=1`}>Open full screen</a>
        </div>
      </div>
      <iframe src={`/api/files/${file.id}?view=1`} title={book.name} />
    </div>
  );
}
