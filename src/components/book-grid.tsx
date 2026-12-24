import Link from "next/link";
import { BookCover } from "@/components/book-cover";
import type { BookCardData } from "@/lib/books";

export function BookGrid({ books, empty }: { books: BookCardData[]; empty: string }) {
  if (!books.length) return <p className="empty">{empty}</p>;
  return (
    <ul className="grid">
      {books.map((book) => (
        <li key={book.id}>
          <Link className="book" href={`/books/${book.id}`}>
            <BookCover book={book} />
            <strong>{book.name}</strong>
            <span className="muted">{book.writer}</span>
            <span className="muted small">
              On {book.shelves} {book.shelves === 1 ? "shelf" : "shelves"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
