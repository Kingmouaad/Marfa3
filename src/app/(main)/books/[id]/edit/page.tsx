import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookForm } from "@/components/book-form";
import { DeleteBook } from "@/components/delete-book";
import { requireAuthor } from "@/lib/auth/guards";
import { findBooks, getBook } from "@/lib/books";

export const metadata: Metadata = { title: "Edit book" };

export default async function EditBookPage({ params }: PageProps<"/books/[id]/edit">) {
  const user = await requireAuthor();
  const { id } = await params;
  const [book, [card]] = await Promise.all([getBook(id), findBooks({ ids: [id], limit: 1 })]);
  if (!book || !card || book.publisherId !== user.id) notFound();
  return (
    <div className="medium">
      <header>
        <p className="eyebrow">For authors</p>
        <h1>Edit book</h1>
      </header>
      <BookForm
        writer={book.writer}
        book={{
          id,
          name: book.name,
          description: book.description,
          category: book.category,
          language: book.language,
          year: book.year,
          cover: card.cover,
          files: book.files,
        }}
      />
      <DeleteBook id={id} name={book.name} />
    </div>
  );
}
